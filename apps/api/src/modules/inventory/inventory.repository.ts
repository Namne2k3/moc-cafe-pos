import type { Ingredient, Purchase, PurchaseLine, User } from '#shared/model';
import { Inject, Injectable } from '@nestjs/common';
import { Db } from '../../database/database.service';
import { type Sql } from '../../database/sql';
import {
  type SaveIngredientDto,
  type SavePurchaseDto,
  type SaveSupplierDto,
  type StockMovementsDto,
} from './dto/inventory.dto';

@Injectable()
export class InventoryRepository {
  constructor(@Inject(Db) private readonly db: Db) {}
  requireActiveIngredient(db: Sql, ingredient_id: string) {
    return db.one(
      'SELECT id FROM ingredients WHERE id=$1 AND active',
      [ingredient_id],
      'Nguyên liệu đã ngừng sử dụng.',
    );
  }
  receivePurchase(db: Sql, purchaseId: string) {
    return db.run("UPDATE purchases SET state='received',received_at=now() WHERE id=$1", [purchaseId]);
  }
  suppliers(db: Sql) {
    return db.all(
      `SELECT s.*,coalesce(sum(p.total) FILTER(WHERE p.state='received' AND paid_at IS NULL),0) debt FROM suppliers s LEFT JOIN purchases p ON p.supplier_id=s.id GROUP BY s.id ORDER BY s.name`,
    );
  }
  lots(db: Sql) {
    return db.all(
      'SELECT l.*,p.number FROM lots l LEFT JOIN purchases p ON p.id=l.purchase_id WHERE l.qty>0 ORDER BY expires_on NULLS LAST,l.received_at',
    );
  }
  purchases(db: Sql) {
    return db.all(
      `SELECT p.*,s.name supplier_name,u.name actor FROM purchases p LEFT JOIN suppliers s ON s.id=p.supplier_id JOIN staff u ON u.id=p.created_by WHERE p.paid_at IS NULL OR p.created_at>=now()-interval '180 days' ORDER BY p.created_at DESC`,
    );
  }
  movements(q: StockMovementsDto) {
    return this.db.all(
      `SELECT m.*,i.name,i.unit,coalesce(u.name,'Hệ thống') actor,o.number order_number
  FROM stock_moves m JOIN ingredients i ON i.id=m.ingredient_id LEFT JOIN staff u ON u.id=m.actor_id LEFT JOIN orders o ON o.id=m.order_id
  WHERE ($1::uuid IS NULL OR m.ingredient_id=$1) AND ($2::bigint IS NULL OR m.id<$2) AND ($3::text IS NULL OR m.kind=$3) ORDER BY m.id DESC LIMIT 100`,
      [q.ingredient_id, q.before, q.kind],
    );
  }
  saveSupplier(db: Sql, pk: string | undefined, input: Omit<SaveSupplierDto, 'id'>) {
    return db.save('suppliers', pk, input);
  }
  ingredient(db: Sql, pk: string) {
    return db.one<Ingredient>('SELECT * FROM stock_summary WHERE id=$1', [pk]);
  }
  hasStockHistory(db: Sql, pk: string) {
    return db.first(
      'SELECT id FROM lots WHERE ingredient_id=$1 UNION ALL SELECT product_id FROM recipes WHERE ingredient_id=$1 UNION ALL SELECT product_id FROM toppings WHERE ingredient_id=$1 LIMIT 1',
      [pk],
    );
  }
  inRecipes(db: Sql, pk: string) {
    return db.first(
      'SELECT 1 FROM (SELECT product_id,ingredient_id FROM recipes UNION ALL SELECT product_id,ingredient_id FROM toppings) r JOIN products p ON p.id=r.product_id WHERE r.ingredient_id=$1 AND p.active',
      [pk],
    );
  }
  saveIngredient(db: Sql, pk: string | undefined, input: Omit<SaveIngredientDto, 'id'>) {
    return db.save('ingredients', pk, input);
  }
  activeStock(db: Sql, ingredient_id: string) {
    return db.one<Ingredient>('SELECT * FROM stock_summary WHERE id=$1 AND active', [ingredient_id]);
  }
  draftPurchase(db: Sql, inputId: string) {
    return db.one<Purchase>(
      "SELECT * FROM purchases WHERE id=$1 AND state='draft'",
      [inputId],
      'Chỉ sửa được phiếu nháp.',
    );
  }
  invoiceExists(db: Sql, invoice_ref: string | null) {
    return db.first<{ number: number }>(
      "SELECT number FROM purchases WHERE invoice_ref=$1 AND state<>'cancelled'",
      [invoice_ref],
    );
  }
  requireSupplier(db: Sql, supplier_id: string) {
    return db.one(
      'SELECT id FROM suppliers WHERE id=$1 AND active',
      [supplier_id],
      'Nhà cung cấp đã ngừng hợp tác.',
    );
  }
  lineIngredient(db: Sql, ingredient_id: string) {
    return db.one<Ingredient>('SELECT name,unit FROM ingredients WHERE id=$1 AND active', [
      ingredient_id,
    ]);
  }
  savePurchase(
    db: Sql,
    {
      a,
      invoice_ref,
      invoice_total,
      invoice_day,
      lines,
      total,
      user,
    }: {
      a: SavePurchaseDto;
      invoice_ref: string | null;
      invoice_total: number | null;
      invoice_day: string | null;
      lines: PurchaseLine[];
      total: number;
      user: User;
    },
  ) {
    return db.save('purchases', a.id, {
      invoice_ref,
      invoice_total,
      invoice_day,
      lines: JSON.stringify(lines),
      total,
      supplier_id: a.supplier_id,
      note: a.note,
      due_on: a.due_on,
      created_by: user.id,
      state: 'draft',
      estimated: false,
    });
  }
  purchase(db: Sql, pk: string) {
    return db.one<Purchase>('SELECT * FROM purchases WHERE id=$1', [pk]);
  }
  lockPurchase(db: Sql, pk: string) {
    return db.one<Purchase>('SELECT * FROM purchases WHERE id=$1 FOR UPDATE', [pk]);
  }
  cancelPurchase(db: Sql, purchaseId: string) {
    return db.run("UPDATE purchases SET state='cancelled' WHERE id=$1", [purchaseId]);
  }
}
