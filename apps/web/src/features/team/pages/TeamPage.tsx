import { addDays, dateVN } from '#shared/domain';
import { type Attendance, type Schedule, type Staff } from '#shared/model';
import { teamApi } from '@/features/team/api/team.api';
import { useTeam } from '@/features/team/hooks/useTeamQueries';
import { useAction } from '@/shared/hooks/useAction';
import { stamp, time } from '@/shared/lib/format';
import { useCafe } from '@/shared/session/cafe-context';
import { Button } from '@/shared/ui/Button';
import { DateControl } from '@/shared/ui/DateControl';
import { Loading } from '@/shared/ui/Feedback';
import { PageHead } from '@/shared/ui/Layout';
import { Confirm } from '@/shared/ui/Modal';
import { Tabs } from '@/shared/ui/Navigation';
import { CalendarClock, Clock3, Plus, UserPlus } from 'lucide-react';
import { useState } from 'react';
import { AttendanceTable } from '../components/AttendanceTable';
import { Payroll } from '../components/Payroll';
import { ScheduleList } from '../components/ScheduleList';
import { SlotForm } from '../components/SlotForm';
import { StaffForm } from '../components/StaffForm';
import { StaffList } from '../components/StaffList';

export default function Team() {
  const c = useCafe();
  const [tab, pick] = useState(c.manage ? 'staff' : 'schedule');
  const [range, setRange] = useState({ start: addDays(dateVN(), -7), end: addDays(dateVN(), 7) });
  const { data, error } = useTeam(range);
  const [person, setPerson] = useState<Staff | null>();
  const [schedule, setSchedule] = useState<Schedule | null>();
  const [attendance, setAttendance] = useState<Attendance | null>();
  const [cancel, setCancel] = useState<Schedule>();
  const { run, busy } = useAction();
  if (!data) return <Loading error={error} />;
  const canAdjust = (r: Attendance) =>
    c.owner ||
    (c.manage &&
      ['barista', 'cashier', 'server'].includes(
        data.staff.find((p) => p.id === r.staff_id)?.role || '',
      ));
  return (
    <>
      <PageHead
        title={c.manage ? 'Nhân viên' : 'Lịch làm & chấm công'}
        sub={c.clock_in ? 'Đã vào làm lúc ' + stamp(c.clock_in) : 'Bạn chưa chấm công vào'}
      >
        <Button
          icon={Clock3}
          busy={busy}
          onClick={() =>
            void run(teamApi.clock, { action: c.clock_in ? 'out' : 'in' }, 'Đã ghi nhận chấm công')
          }
        >
          {c.clock_in ? 'Chấm công ra' : 'Chấm công vào'}
        </Button>
        {tab === 'staff' && c.owner && (
          <Button variant="green" icon={UserPlus} onClick={() => setPerson(null)}>
            Thêm nhân viên
          </Button>
        )}
        {tab === 'schedule' && c.manage && (
          <Button variant="green" icon={CalendarClock} onClick={() => setSchedule(null)}>
            Xếp lịch làm
          </Button>
        )}
        {tab === 'time' && c.manage && (
          <Button variant="green" icon={Plus} onClick={() => setAttendance(null)}>
            Bổ sung công
          </Button>
        )}
      </PageHead>
      <div className="toolbar push">
        <Tabs
          value={tab}
          onChange={pick}
          items={[
            ['staff', c.manage ? 'Nhân sự' : 'Hồ sơ'],
            ['schedule', 'Lịch làm'],
            ['time', 'Chấm công'],
            ['pay', 'Bảng lương'],
          ]}
        />
        {tab !== 'staff' && <DateControl value={range} onChange={setRange} />}
      </div>
      {tab === 'staff' && <StaffList data={data} setPerson={setPerson} />}
      {tab === 'schedule' && (
        <ScheduleList data={data} setSchedule={setSchedule} setCancel={setCancel} />
      )}
      {tab === 'time' && (
        <AttendanceTable data={data} canAdjust={canAdjust} setAttendance={setAttendance} />
      )}
      {tab === 'pay' && <Payroll data={data} range={range} />}
      {person !== undefined && (
        <StaffForm staff={person || undefined} onClose={() => setPerson(undefined)} />
      )}
      {schedule !== undefined && (
        <SlotForm data={data} schedule={schedule || undefined} onClose={() => setSchedule(undefined)} />
      )}
      {attendance !== undefined && (
        <SlotForm
          data={data}
          attendance={attendance || undefined}
          correction
          onClose={() => setAttendance(undefined)}
        />
      )}
      {cancel && (
        <Confirm
          title="Hủy lịch làm?"
          danger
          action="Hủy lịch"
          onClose={() => setCancel(undefined)}
          busy={busy}
          accept={async () => {
            if (await run(teamApi.schedule, { ...cancel, cancelled: true }, 'Đã hủy lịch'))
              setCancel(undefined);
          }}
        >
          {cancel.name} · {stamp(cancel.starts_at)} – {time(cancel.ends_at)}
        </Confirm>
      )}
    </>
  );
}
