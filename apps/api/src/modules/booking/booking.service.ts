import { request, selection } from '#shared/contracts/booking';
import { id } from '#shared/contracts/fields';
import { addDays, dateVN, requireRule } from '#shared/domain';
import type { Shop } from '#shared/model';
import { Inject, Injectable } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { type CommandContext } from '../../common/commands/command-context';
import { Commands } from '../../common/commands/commands.service';
import { digest } from '../../common/lib/digest';
import { cfg } from '../../config/environment';
import { Db } from '../../database/database.service';
import { type Sql } from '../../database/sql';
import { Bus } from '../../infrastructure/redis/redis.service';
import { BookingRepository } from './booking.repository';

@Injectable()
export class BookingService {
  constructor(
    @Inject(BookingRepository) private readonly repository: BookingRepository,
    @Inject(Db) private readonly db: Db,
    @Inject(Commands) private readonly commands: Commands,
    @Inject(Bus) private readonly bus: Bus,
  ) {}
  // Choose the smallest suitable table per time. No other customer's name,
  // exact occupancy, table ID or ordering token crosses the public API.
  private async available(db: Sql, s: Shop, on: string, count: number) {
    requireRule(
      on >= dateVN() && on <= addDays(dateVN(), 30),
      'Vui lòng chọn ngày trong vòng 30 ngày tới.',
    );
    if (!s.booking_enabled) return [];
    return this.repository.availableSlots(db, on, s, count);
  }

  async slots(ip: string | undefined, query: unknown) {
    await this.bus.throttle('booking-read:' + ip, 240);
    const input = selection.parse(query);
    const s = await this.repository.shop(this.db);
    const slots = await this.available(this.db, s, input.day, input.guests);
    return {
      name: s.name,
      address: s.address,
      phone: s.phone,
      enabled: s.booking_enabled,
      duration: s.booking_duration,
      slots: slots.map((r) => r.time),
      demo: cfg.demo,
    };
  }
  async create(command: CommandContext, body: unknown) {
    await this.bus.throttle('booking-write:' + command.ip, 15, 600);
    const input = request.parse(body);
    await this.bus.throttle('booking-phone:' + input.phone, 6, 3600);
    const result = await this.commands.execute(command, 'booking:' + digest(input.phone), async (db) => {
      const s = await this.repository.shop(db);
      requireRule(s.booking_enabled, 'Quán đang tạm ngừng nhận đặt chỗ trực tuyến.');
      const slot = (await this.available(db, s, input.day, input.guests)).find(
        (r) => r.time === input.time,
      );
      requireRule(slot, 'Khung giờ vừa hết chỗ. Chọn giờ khác giúp quán nhé.');
      const current = await this.repository.overlappingReservation(db, input.phone, slot);
      requireRule(!current, 'Đã có lịch trùng giờ. Liên hệ quán nếu bạn cần thay đổi.');
      const token = randomUUID();
      const reservation = await this.repository.createReservation(db, input, slot, token);
      await db.audit(null, 'Khách đặt bàn trực tuyến', reservation, {
        guests: input.guests,
        starts_at: slot.starts_at,
      });
      return { token };
    });
    this.bus.changed();
    return result;
  }
  async detail(ip: string | undefined, token: string) {
    await this.bus.throttle('booking-status:' + ip, 180);
    return this.repository.details(id.parse(token));
  }
  async cancel(command: CommandContext, token: string) {
    await this.bus.throttle('booking-cancel:' + command.ip, 30);
    const result = await this.commands.execute(
      command,
      'cancel-reservation:' + id.parse(token),
      async (db) => {
        const entry = await this.repository.cancel(db, token);
        await db.audit(null, 'Khách tự hủy đặt bàn', entry.id);
        return { ok: true };
      },
    );
    this.bus.changed();
    return result;
  }
}
