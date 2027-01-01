import { type Team, type Attendance } from '#shared/model';

import { download } from '@/shared/lib/files';
import { money, stamp } from '@/shared/lib/format';
import { IconButton } from '@/shared/ui/Button';
import { ExportBtn } from '@/shared/ui/ExportBtn';
import { Empty } from '@/shared/ui/Feedback';
import { Panel } from '@/shared/ui/Layout';
import { Chip } from '@/shared/ui/Status';
import { Clock3, Edit3 } from 'lucide-react';
import { duration } from '../lib/payroll';

type Props = {
  data: Team;
  canAdjust: (r: Attendance) => boolean;
  setAttendance: (value: Attendance | null | undefined) => void;
};

export function AttendanceTable({ data, canAdjust, setAttendance }: Props) {
  return (
    <Panel
      title="Bảng chấm công"
      extra={
        <ExportBtn
          onClick={() =>
            download('cham-cong', [
              ['Nhân viên', 'Vào', 'Ra', 'Phút', 'Tiền công', 'Ghi chú'],
              ...data.attendance.map((a) => [
                a.name,
                a.clock_in,
                a.clock_out,
                a.minutes,
                a.wages,
                a.note,
              ]),
            ])
          }
        />
      }
    >
      {data.attendance.length ? (
        <div className="table-wrap">
          <table className="table moc-table">
            <thead>
              <tr>
                <th>Nhân viên</th>
                <th>Giờ vào</th>
                <th>Giờ ra</th>
                <th>Thời lượng</th>
                <th>Tiền công</th>
                <th>Ghi chú</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {data.attendance.map((a) => (
                <tr key={a.id}>
                  <td>
                    <strong>{a.name}</strong>
                  </td>
                  <td>{stamp(a.clock_in)}</td>
                  <td>
                    {a.clock_out ? (
                      stamp(a.clock_out)
                    ) : (
                      <Chip tone="green" dot>
                        Đang làm
                      </Chip>
                    )}
                  </td>
                  <td>{duration(a.minutes)}</td>
                  <td>{a.clock_out ? money(a.wages) : '—'}</td>
                  <td className="wrap-text">{a.note}</td>
                  <td>
                    {a.payout_id ? (
                      <Chip tone="green">Đã trả</Chip>
                    ) : (
                      canAdjust(a) && (
                        <IconButton
                          icon={Edit3}
                          label="Điều chỉnh chấm công"
                          onClick={() => setAttendance(a)}
                        />
                      )
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <Empty icon={Clock3} title="Chưa có dữ liệu chấm công" />
      )}
    </Panel>
  );
}
