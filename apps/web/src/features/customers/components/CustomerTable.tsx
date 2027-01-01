import type { Customer } from '#shared/model';
import { initials, money, num, stamp } from '@/shared/lib/format';
import { IconButton } from '@/shared/ui/Button';
import { Chip } from '@/shared/ui/Status';
import { Eye } from 'lucide-react';

type Props = { data: Customer[]; select: (value: string | undefined) => void };

export function CustomerTable({ data, select }: Props) {
  return (
    <div className="table-wrap">
      <table className="table moc-table">
        <thead>
          <tr>
            <th>Thành viên</th>
            <th>Điện thoại</th>
            <th>Đã mua</th>
            <th>Tổng chi</th>
            <th>Điểm</th>
            <th>Gần nhất</th>
            <th />
          </tr>
        </thead>
        <tbody>
          {data.map((c) => (
            <tr key={c.id} className="clickable" onClick={() => select(c.id)}>
              <td>
                <div className="inline-center">
                  <span className="initials">{initials(c.name)}</span>
                  <strong>{c.name}</strong>
                </div>
              </td>
              <td>{c.phone}</td>
              <td>{num(c.visits)} lần</td>
              <td>{money(c.spent)}</td>
              <td>
                <Chip tone="green">{num(c.points)} điểm</Chip>
              </td>
              <td>{c.last_visit ? stamp(c.last_visit) : '—'}</td>
              <td>
                <IconButton label={'Xem ' + c.name} icon={Eye} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
