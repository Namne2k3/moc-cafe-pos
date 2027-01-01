import { requireRule } from '#shared/domain';
import { managerRoles, salesRoles, tillRoles, type User } from '#shared/model';
import { Inject, Injectable } from '@nestjs/common';
import { Banks } from 'vietnam-qr-pay';
import { type StaffCommand } from '../../common/commands/command-context';
import { Commands } from '../../common/commands/commands.service';
import { canInvoice, cfg, outputs } from '../../config/environment';
import { Db } from '../../database/database.service';
import { Bus } from '../../infrastructure/redis/redis.service';
import { inventory } from '../inventory/stock';
import { retryJob } from '../jobs/queue';
import { AdminRepository } from './admin.repository';
import { type AuditLogDto, type ListJobsDto, type ShopSettingsDto } from './dto/admin.dto';

@Injectable()
export class AdminService {
  constructor(
    @Inject(AdminRepository) private readonly repository: AdminRepository,
    @Inject(Db) private readonly db: Db,
    @Inject(Commands) private readonly commands: Commands,
    @Inject(Bus) private readonly bus: Bus,
  ) {}
  async context(user: User) {
    const manage = managerRoles.includes(user.role);
    const till = tillRoles.includes(user.role);
    const shop = await this.repository.shop();
    if (!till) {
      shop.bank_account = '';
      shop.bank_bin = '';
      shop.bank_owner = '';
    }
    const shift = await this.repository.currentShift(till);
    const time = await this.repository.currentClock(user.id);
    const active = await this.repository.orderCounts();
    const { tasks } = await this.repository.pendingTasks(shift?.id);
    const requests = salesRoles.includes(user.role) ? await this.repository.serviceRequests() : [];
    const items = manage ? await inventory(this.db) : [];
    const stats = manage ? await this.repository.alerts() : { failed: 0, unmatched: 0, due: 0 };
    return {
      shop,
      shift: shift ?? null,
      clock_in: time?.clock_in ?? null,
      ...active,
      requests,
      request_count: requests.length,
      tasks: shift ? tasks : 0,
      ...stats,
      low: items.filter((i) => i.active && i.low).length,
      expiring: items.filter((i) => i.expired || i.expiring).length,
      sepay: !!cfg.sepay,
      invoices: canInvoice,
      printing: !!(outputs.kitchen || outputs.receipt),
      outputs,
      redis: this.bus.ready,
    };
  }
  async banks() {
    return Banks.filter((b) => b.vietQRStatus === 1)
      .map((b) => ({ bin: b.bin, name: b.shortName || b.name }))
      .sort((a, b) => a.name.localeCompare(b.name));
  }
  async save(command: StaffCommand, input: ShopSettingsDto) {
    requireRule(
      input.booking_close - input.booking_open >= input.booking_duration,
      'Giờ kết thúc cần đủ cho ít nhất một lượt đặt bàn.',
    );
    if (input.bank_account || input.bank_bin || input.bank_owner) {
      requireRule(
        input.bank_account &&
          input.bank_owner &&
          Banks.some((b) => b.bin === input.bank_bin && b.vietQRStatus === 1),
        'Nhập đủ ngân hàng hỗ trợ VietQR, số tài khoản và tên chủ tài khoản.',
      );
      requireRule(!cfg.demo, 'Không lưu tài khoản nhận tiền thật trên quán mẫu.');
    }
    return this.commands.run(command, async (db, user) => {
      const entries = Object.entries(input);
      const old = await this.repository.settings(db);
      const changed = entries.filter(([key, value]) => old[key] !== value).map(([k]) => k);
      await this.repository.updateSettings(db, entries);
      await db.audit(user, 'Cập nhật quán', input.name, { changed });
      return { ok: true };
    });
  }
  async jobs(q: ListJobsDto) {
    return this.repository.deliveryJobs(q);
  }
  async retry(pk: string, command: StaffCommand) {
    return this.commands.run(command, async (db, user) => {
      await retryJob(db, pk);
      await db.audit(user, 'Gửi lại tác vụ', pk);
      return { ok: true };
    });
  }
  async audit(a: AuditLogDto) {
    return this.repository.auditLog(a);
  }
}
