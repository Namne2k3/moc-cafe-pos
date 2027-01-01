import { requireRule } from '#shared/domain';
import { Inject, Injectable } from '@nestjs/common';
import { type StaffCommand } from '../../common/commands/command-context';
import { Commands } from '../../common/commands/commands.service';
import {
  type ListTablesDto,
  type ReservationStatusDto,
  type ReserveTableDto,
  type SaveTableDto,
} from './dto/tables.dto';
import { TablesRepository } from './tables.repository';

@Injectable()
export class TablesService {
  constructor(
    @Inject(TablesRepository) private readonly repository: TablesRepository,
    @Inject(Commands) private readonly commands: Commands,
  ) {}
  async resolveRequest(pk: string, command: StaffCommand) {
    return this.commands.run(command, async (db, user) => {
      const call = await this.repository.resolveRequest(db, pk, user.id);
      await db.audit(user, 'Đã hỗ trợ tại bàn', call.order_id, { kind: call.kind });
      return { ok: true };
    });
  }
  async save(command: StaffCommand, body: SaveTableDto) {
    const { id: pk, ...data } = body;
    return this.commands.run(command, async (db, user) => {
      if (pk && !data.active) {
        const busy = await this.repository.hasActiveOrders(db, pk);
        requireRule(!busy, 'Bàn còn đơn hoặc lịch đặt chưa xong.');
      }
      if (pk)
        requireRule(
          !(await this.repository.scheduledBookings(db, pk, data.seats)),
          'Số ghế ít hơn lượng khách đã đặt.',
        );
      const saved = await this.repository.saveTable(db, pk, data);
      await db.audit(user, 'Lưu bàn', data.name, { id: saved, active: data.active });
      return { id: saved };
    });
  }
  async rotate(pk: string, command: StaffCommand) {
    return this.commands.run(command, async (db, user) => {
      const t = await this.repository.rotateToken(db, pk);
      await db.audit(user, 'Đổi mã QR bàn', t.name);
      return { token: t.token };
    });
  }
  async list(q: ListTablesDto) {
    return this.repository.reservations(q);
  }
  async reserve(command: StaffCommand, body: ReserveTableDto) {
    const { id: pk, ...r } = body;
    const start = Date.parse(r.starts_at),
      end = Date.parse(r.ends_at);
    requireRule(
      end > start && end - start <= 86400000 && end > Date.now(),
      'Chọn giờ đến và giờ kết thúc hợp lệ trong vòng 24 giờ.',
    );
    return this.commands.run(command, async (db, user) => {
      if (pk) await this.repository.scheduledReservation(db, pk);
      const t = await this.repository.activeTable(db, r.table_id);
      requireRule(t.seats >= r.guests, 'Bàn không đủ ghế.');
      const conflict = await this.repository.overlapping(db, r, pk);
      requireRule(!conflict, 'Bàn đã được đặt vào khoảng giờ này.');
      const saved = await this.repository.saveReservation(db, pk, r, user.id);
      await db.audit(user, 'Đặt bàn', t.name, { id: saved, guests: r.guests, starts_at: r.starts_at });
      return { id: saved };
    });
  }
  async status(pk: string, command: StaffCommand, body: ReservationStatusDto) {
    const { state } = body;
    return this.commands.run(command, async (db, user) => {
      const r = await this.repository.reservation(db, pk);
      requireRule(
        state === 'done' ? r.state === 'arrived' : r.state === 'booked',
        'Trạng thái lịch đặt đã thay đổi.',
      );
      if (state === 'arrived')
        requireRule(!(await this.repository.seatedGuests(db, r.table_id)), 'Còn khách chưa rời bàn.');
      await this.repository.updateStatus(db, pk, state);
      await db.audit(user, 'Cập nhật lịch đặt', pk, { state });
      return { ok: true };
    });
  }
}
