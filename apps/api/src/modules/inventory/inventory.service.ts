import { dateVN, requireRule, roundQty } from '#shared/domain';
import type { Purchase, PurchaseLine, User } from '#shared/model';
import { Inject, Injectable } from '@nestjs/common';
import { type StaffCommand } from '../../common/commands/command-context';
import { Commands } from '../../common/commands/commands.service';
import { Db } from '../../database/database.service';
import { type Sql } from '../../database/sql';
import { payPurchase } from '../finance/drawer';
import {
  type AdjustStockDto,
  type ProcessPurchaseDto,
  type SaveIngredientDto,
  type SavePurchaseDto,
  type SaveSupplierDto,
  type StockMovementsDto,
} from './dto/inventory.dto';
import { InventoryRepository } from './inventory.repository';
import { addLot, inventory, useStock } from './stock';

@Injectable()
export class InventoryService {
  constructor(
    @Inject(InventoryRepository) private readonly repository: InventoryRepository,
    @Inject(Db) private readonly db: Db,
    @Inject(Commands) private readonly commands: Commands,
  ) {}
  private async receive(db: Sql, user: User, p: Purchase) {
    requireRule(p.state === 'draft', 'Phiếu đã được xử lý.');
    requireRule(
      !p.estimated,
      'Kiểm tra giá, số lượng và hạn dùng của phiếu dự trù trước khi nhận hàng.',
    );
    for (const item of p.lines) {
      await this.repository.requireActiveIngredient(db, item.ingredient_id);
      await addLot(db, user, item, 'purchase', 'Phiếu nhập #' + p.number, p.id);
    }
    await this.repository.receivePurchase(db, p.id);
    await db.audit(user, 'Nhập hàng', p.number, { total: p.total });
  }

  async view() {
    return this.db.tx(
      async (db) => ({
        ingredients: await inventory(db),
        suppliers: await this.repository.suppliers(db),
        lots: await this.repository.lots(db),
        purchases: await this.repository.purchases(db),
      }),
      { read: true },
    );
  }
  async moves(q: StockMovementsDto) {
    return this.repository.movements(q);
  }
  async supplier(command: StaffCommand, body: SaveSupplierDto) {
    const { id: pk, ...input } = body;
    return this.commands.run(command, async (db, user) => {
      const saved = await this.repository.saveSupplier(db, pk, input);
      await db.audit(user, 'Lưu nhà cung cấp', input.name, { id: saved });
      return { id: saved };
    });
  }
  async ingredient(command: StaffCommand, body: SaveIngredientDto) {
    const { id: pk, ...input } = body;
    requireRule(input.target >= input.minimum, 'Lượng cần duy trì phải từ ngưỡng cảnh báo trở lên.');
    return this.commands.run(command, async (db, user) => {
      if (pk) {
        const old = await this.repository.ingredient(db, pk);
        if (old.unit !== input.unit)
          requireRule(
            !(await this.repository.hasStockHistory(db, pk)),
            'Không đổi đơn vị khi đã có giao dịch hoặc công thức.',
          );
        if (!input.active) {
          requireRule(old.qty === 0, 'Cần xử lý tồn kho còn lại trước khi ngừng sử dụng.');
          requireRule(
            !(await this.repository.inRecipes(db, pk)),
            'Nguyên liệu vẫn có trong thực đơn đang bán.',
          );
        }
      }
      const saved = await this.repository.saveIngredient(db, pk, input);
      await db.audit(user, 'Lưu nguyên liệu', input.name, { id: saved, unit: input.unit });
      return { id: saved };
    });
  }
  async adjust(command: StaffCommand, a: AdjustStockDto) {
    return this.commands.run(command, async (db, user) => {
      const item = await this.repository.activeStock(db, a.ingredient_id);
      if (a.kind === 'count')
        requireRule(a.expected === item.qty, 'Số tồn đã thay đổi. Kiểm tra lại trước khi xác nhận.');
      const delta = a.kind === 'waste' ? -a.quantity : roundQty(a.quantity - item.qty);
      if (delta === 0) {
        requireRule(a.kind === 'count', 'Số lượng hao hụt cần lớn hơn 0.');
        await db.audit(user, 'Kiểm kê khớp sổ', item.name, {
          quantity: item.qty,
          unit: item.unit,
          note: a.note,
        });
        return { ok: true };
      }
      if (delta < 0) {
        await useStock(
          db,
          user,
          [{ ingredient_id: item.id, quantity: -delta }],
          a.kind,
          a.note,
          undefined,
          a.lot_id,
        );
      } else {
        await addLot(
          db,
          user,
          {
            ingredient_id: item.id,
            quantity: delta,
            cost: a.cost ?? Math.round(delta * item.unit_cost),
            expires_on: a.expires_on || null,
          },
          'count',
          a.note,
        );
      }
      await db.audit(user, a.kind === 'waste' ? 'Ghi hao hụt' : 'Kiểm kê', item.name, {
        delta,
        unit: item.unit,
        note: a.note,
      });
      return { ok: true };
    });
  }
  async purchase(command: StaffCommand, a: SavePurchaseDto) {
    return this.commands.run(command, async (db, user) => {
      const old = a.id ? await this.repository.draftPurchase(db, a.id) : null;
      const doc = a.document;
      requireRule(!doc || !a.id, 'Không ghi đè hóa đơn nguồn của phiếu nháp.');
      const invoice_ref = doc
        ? [doc.tax, doc.series, doc.number.replace(/^0+(?=\d)/, '')].join(':')
        : old?.invoice_ref || null;
      const invoice_total = doc?.total ?? old?.invoice_total ?? null;
      const invoice_day = doc?.day ?? old?.invoice_day ?? null;
      if (doc) {
        requireRule(doc.day <= dateVN(), 'Ngày hóa đơn nhập không được sau hôm nay.');
        const duplicate = await this.repository.invoiceExists(db, invoice_ref);
        requireRule(!duplicate, 'Hóa đơn đã có trong phiếu mua #' + duplicate?.number + '.');
      }
      const lines: PurchaseLine[] = [];
      if (a.supplier_id) await this.repository.requireSupplier(db, a.supplier_id);
      for (const line of a.lines) {
        const item = await this.repository.lineIngredient(db, line.ingredient_id);
        requireRule(!line.expires_on || line.expires_on >= dateVN(), 'Lô hàng đã quá hạn.');
        lines.push({ ...line, name: item.name, unit: item.unit });
      }
      const total = lines.reduce((s, l) => s + l.cost, 0);
      requireRule(
        invoice_total == null || total === invoice_total,
        'Tổng tiền các lô phải khớp với hóa đơn nguồn.',
      );
      requireRule(total <= 1000000000, 'Tổng phiếu vượt giới hạn 1 tỷ đồng.');
      const pk = await this.repository.savePurchase(db, {
        a,
        invoice_ref,
        invoice_total,
        invoice_day,
        lines,
        total,
        user,
      });
      const p = await this.repository.purchase(db, pk);
      if (a.receive) {
        await this.receive(db, user, p);
        if (a.method || !p.total) await payPurchase(db, user, pk, a.method || 'transfer');
      } else await db.audit(user, 'Lưu đơn mua nháp', p.number, { total });
      return { id: pk };
    });
  }
  async process(pk: string, command: StaffCommand, a: ProcessPurchaseDto) {
    return this.commands.run(command, async (db, user) => {
      const p = await this.repository.lockPurchase(db, pk);
      if (a.action === 'cancel') {
        requireRule(p.state === 'draft', 'Chỉ hủy được đơn nháp.');
        await this.repository.cancelPurchase(db, p.id);
        await db.audit(user, 'Hủy đơn mua', p.number);
      } else {
        if (a.action === 'receive') await this.receive(db, user, p);
        if (a.action === 'pay') requireRule(a.method, 'Chọn phương thức chi trả.');
        if (a.method || p.total === 0) await payPurchase(db, user, p.id, a.method || 'transfer');
      }
      return { ok: true };
    });
  }
}
