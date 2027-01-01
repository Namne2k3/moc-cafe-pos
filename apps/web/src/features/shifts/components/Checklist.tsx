import { periods, type Routine } from '#shared/model';
import { shiftsApi } from '@/features/shifts/api/shifts.api';
import { useRoutines } from '@/features/shifts/hooks/useShiftsQueries';
import { useAction } from '@/shared/hooks/useAction';
import { time } from '@/shared/lib/format';
import { useCafe } from '@/shared/session/cafe-context';
import { Button, IconButton } from '@/shared/ui/Button';
import { Loading } from '@/shared/ui/Feedback';
import { CheckBox } from '@/shared/ui/Fields';
import { Panel } from '@/shared/ui/Layout';
import { Chip } from '@/shared/ui/Status';
import { Edit3, Plus } from 'lucide-react';
import { useState } from 'react';
import { RoutineEdit } from './RoutineEdit';

export function Checklist() {
  const { data, error } = useRoutines();
  const { run, busy } = useAction();
  const { shift, manage, tasks } = useCafe();
  const [edit, set] = useState<Routine | null>();
  const [all, show] = useState(false);
  const total = data?.filter((r) => r.active).length || 0;
  return (
    <Panel
      title="Công việc trong ca"
      sub={shift ? total - tasks + ' / ' + total + ' việc đã xong' : 'Tự tạo danh sách khi mở ca'}
      extra={
        manage && (
          <Button size="sm" icon={Plus} onClick={() => set(null)}>
            Thêm việc
          </Button>
        )
      }
    >
      {!data ? (
        <Loading error={error} short />
      ) : (
        <div className="stack">
          {Object.entries(periods).map(([period, label]) => (
            <div className="task-period" key={period}>
              <h3>{label}</h3>
              {data
                .filter((r) => r.period === period && (r.active || (manage && all)))
                .map((r) => (
                  <div key={r.id} className="row-flex task-row">
                    <CheckBox
                      disabled={!shift || busy || !r.active}
                      checked={!!r.checked_at}
                      onValue={(checked) =>
                        shift && void run(shiftsApi.check(r.id), { shift_id: shift.id, checked })
                      }
                    >
                      <span className={r.checked_at ? 'crossed' : ''}>{r.name}</span>
                      {!!r.checked_at && (
                        <span className="sub d-block">
                          {r.actor} · {time(r.checked_at)}
                        </span>
                      )}
                      {!r.active && <Chip>Đã ẩn</Chip>}
                    </CheckBox>
                    {manage && (
                      <IconButton
                        size="sm"
                        label={'Sửa ' + r.name}
                        icon={Edit3}
                        onClick={() => set(r)}
                      />
                    )}
                  </div>
                ))}
            </div>
          ))}
          {manage && data.some((r) => !r.active) && (
            <CheckBox checked={all} onValue={show}>
              Hiện cả việc đã ẩn
            </CheckBox>
          )}
        </div>
      )}
      {edit !== undefined && <RoutineEdit row={edit || undefined} onClose={() => set(undefined)} />}
    </Panel>
  );
}
