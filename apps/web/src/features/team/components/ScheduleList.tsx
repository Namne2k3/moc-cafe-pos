import { dateVN } from '#shared/domain';
import { type Team, type Schedule } from '#shared/model';

import { fullDate, time } from '@/shared/lib/format';
import { useCafe } from '@/shared/session/cafe-context';
import { IconButton } from '@/shared/ui/Button';
import { Empty } from '@/shared/ui/Feedback';
import { Panel } from '@/shared/ui/Layout';
import { CalendarDays, Clock3, Edit3, X } from 'lucide-react';

type Props = {
  data: Team;
  setSchedule: (value: Schedule | null | undefined) => void;
  setCancel: (value: Schedule | undefined) => void;
};

export function ScheduleList({ data, setSchedule, setCancel }: Props) {
  const c = useCafe();
  return (
    <Panel title="Lịch làm theo ngày">
      {data.schedules.length ? (
        [...new Set(data.schedules.map((s) => dateVN(s.starts_at)))].map((d) => (
          <section key={d} className="schedule-day">
            <h3>
              {dateVN() === d ? 'Hôm nay · ' : ''}
              {fullDate(d)}
            </h3>
            {data.schedules
              .filter((s) => dateVN(s.starts_at) === d)
              .map((s) => (
                <div className="schedule-row" key={s.id}>
                  <span>
                    <Clock3 size={16} /> {time(s.starts_at)} – {time(s.ends_at)}
                    {dateVN(s.ends_at) !== d ? ' (+1)' : ''}
                  </span>
                  <strong>{s.name}</strong>
                  <span className="muted">{s.note}</span>
                  {c.manage && (
                    <div className="chip-row">
                      <IconButton label="Đổi lịch" icon={Edit3} onClick={() => setSchedule(s)} />
                      <IconButton label="Hủy lịch" icon={X} onClick={() => setCancel(s)} />
                    </div>
                  )}
                </div>
              ))}
          </section>
        ))
      ) : (
        <Empty title="Chưa có lịch làm trong kỳ" icon={CalendarDays} />
      )}
    </Panel>
  );
}
