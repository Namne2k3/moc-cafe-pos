import { requireRule } from '#shared/domain';
import { managerRoles, type User } from '#shared/model';
import { Inject, Injectable } from '@nestjs/common';
import { type StaffCommand } from '../../common/commands/command-context';
import { Commands } from '../../common/commands/commands.service';
import { cfg, mailEnabled } from '../../config/environment';
import { hashPassword, token } from '../auth/password';
import {
  type ClockDto,
  type CorrectAttendanceDto,
  type PayrollDto,
  type SaveStaffDto,
  type ScheduleDto,
  type TeamPeriodDto,
} from './dto/team.dto';
import { payStaff } from './payroll';
import { TeamRepository } from './team.repository';

function checkTime(start: string, end: string) {
  const duration = Date.parse(end) - Date.parse(start);
  requireRule(duration > 0 && duration <= 86400000, 'Thời gian phải dương và không quá 24 giờ.');
}
@Injectable()
export class TeamService {
  constructor(
    @Inject(TeamRepository) private readonly repository: TeamRepository,
    @Inject(Commands) private readonly commands: Commands,
  ) {}
  async team(user: User, query: TeamPeriodDto) {
    return this.repository.scheduleAndPayroll(query, managerRoles.includes(user.role) ? null : user.id);
  }
  async payout(command: StaffCommand, a: PayrollDto) {
    return this.commands.run(command, (db, user) => payStaff(db, user, a));
  }
  async staff(command: StaffCommand, body: SaveStaffDto) {
    const { id: pk, password: pass, ...input } = body;
    // Only the demo has disposable passwords. Live invitees choose their own after verifying email.
    if (cfg.demo) requireRule(!!pk || !!pass, 'Cần mật khẩu cho nhân viên mẫu.');
    else {
      requireRule(!pass, 'Nhân viên tự đặt mật khẩu qua liên kết kích hoạt.');
      requireRule(
        pk || (input.email && mailEnabled),
        'Cần cấu hình gửi mã và nhập email của nhân viên.',
      );
    }
    const newHash = pass ? await hashPassword(pass) : !pk ? await hashPassword(token()) : undefined;
    return this.commands.run(command, async (db, user) => {
      if (pk === user.id)
        requireRule(
          input.active && input.role === 'owner' && !pass,
          'Dùng trang cá nhân để đổi mật khẩu. Không thể tự khóa tài khoản.',
        );
      else requireRule(input.role !== 'owner', 'Chỉ có một tài khoản chủ quán.');
      if (pk) {
        const row = await this.repository.employee(db, pk);
        requireRule(
          !input.email || (row.must_change && !!row.email && !row.email_verified_at),
          'Không thể thay email đã liên kết.',
        );
        requireRule(row.role !== 'owner' || pk === user.id, 'Không thể thay đổi chủ quán khác.');
        if (!input.active)
          requireRule(
            !(await this.repository.openAttendance(db, pk)),
            'Cần chấm công ra trước khi khóa.',
          );
        if (newHash || !input.active || row.role !== input.role || row.username !== input.username)
          await this.repository.revokeSessions(db, pk);
      }
      const saved = await this.repository.saveStaff(db, pk, input, newHash);
      await db.audit(user, 'Lưu nhân viên', input.username, {
        role: input.role,
        active: input.active,
        reset: !!pass,
      });
      return { id: saved };
    });
  }
  async schedule(command: StaffCommand, body: ScheduleDto) {
    const { id: pk, ...a } = body;
    checkTime(a.starts_at, a.ends_at);
    return this.commands.run(command, async (db, user) => {
      if (!a.cancelled) {
        await this.repository.activeStaff(db, a.staff_id);
        requireRule(
          !(await this.repository.overlappingSchedule(db, a, pk)),
          'Nhân viên đã được phân ca trùng giờ.',
        );
      }
      const saved = await this.repository.saveSchedule(db, pk, a);
      await db.audit(user, a.cancelled ? 'Hủy lịch làm' : 'Xếp lịch làm', a.staff_id, {
        id: saved,
        starts_at: a.starts_at,
      });
      return { id: saved };
    });
  }
  async clock(command: StaffCommand, a: ClockDto) {
    return this.commands.run(command, async (db, user) => {
      if (a.action === 'in') {
        requireRule(!(await this.repository.currentAttendance(db, user.id)), 'Bạn đã chấm công vào.');
        await this.repository.clockIn(db, user.id);
      } else requireRule(await this.repository.clockOut(db, user.id), 'Bạn chưa chấm công vào.');
      await db.audit(user, a.action === 'in' ? 'Chấm công vào' : 'Chấm công ra');
      return { ok: true };
    });
  }
  async adjust(command: StaffCommand, body: CorrectAttendanceDto) {
    const { id: pk, ...a } = body;
    checkTime(a.clock_in, a.clock_out);
    requireRule(Date.parse(a.clock_out) <= Date.now(), 'Không được ghi công trong tương lai.');
    return this.commands.run(command, async (db, user) => {
      const staff = await this.repository.staffRate(db, a.staff_id);
      requireRule(
        user.role === 'owner' || (!managerRoles.includes(staff.role) && user.id !== staff.id),
        'Chỉ chủ quán được hiệu chỉnh công quản lý.',
      );
      const original = pk ? await this.repository.attendance(db, pk, a.staff_id) : undefined;
      requireRule(!original?.payout_id, 'Lượt công đã chi lương. Không thể sửa số liệu đã chi.');
      requireRule(
        !(await this.repository.overlappingAttendance(db, a, pk)),
        'Bản ghi chấm công bị trùng giờ.',
      );
      const saved = await this.repository.saveAttendance(
        db,
        pk,
        a,
        original?.hourly_rate ?? staff.hourly_rate,
      );
      await db.audit(user, 'Điều chỉnh công', staff.name, { before: original, after: a });
      return { id: saved };
    });
  }
}
