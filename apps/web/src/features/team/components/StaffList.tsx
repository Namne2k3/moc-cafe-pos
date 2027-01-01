import { type Team, roles, type Staff } from '#shared/model';

import { initials, money } from '@/shared/lib/format';
import { useCafe } from '@/shared/session/cafe-context';
import { Button, IconButton } from '@/shared/ui/Button';
import { Panel } from '@/shared/ui/Layout';
import { Chip } from '@/shared/ui/Status';
import { Edit3 } from 'lucide-react';

type Props = { data: Team; setPerson: (value: Staff | null | undefined) => void };

export function StaffList({ data, setPerson }: Props) {
  const c = useCafe();
  return (
    <Panel
      title={
        c.manage
          ? data.staff.filter((s) => s.active).length + ' người đang hoạt động'
          : 'Thông tin của bạn'
      }
    >
      <div className="table-wrap">
        <table className="table moc-table">
          <thead>
            <tr>
              <th>Nhân viên</th>
              <th>Đăng nhập</th>
              <th>Vai trò</th>
              <th>Đơn giá giờ</th>
              <th>Trạng thái</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {data.staff.map((s) => (
              <tr key={s.id}>
                <td>
                  <div className="inline-center">
                    <span className="initials">{initials(s.name)}</span>
                    <strong>{s.name}</strong>
                  </div>
                </td>
                <td>@{s.username}</td>
                <td>{roles[s.role]}</td>
                <td>{money(s.hourly_rate)}</td>
                <td>
                  <Chip tone={!s.active ? 'gray' : s.must_change ? 'amber' : 'green'} dot>
                    {!s.active
                      ? 'Đã khóa'
                      : s.pending
                        ? 'Chờ kích hoạt'
                        : s.must_change
                          ? 'Chờ đổi mật khẩu'
                          : 'Hoạt động'}
                  </Chip>
                </td>
                <td>
                  {c.owner ? (
                    <IconButton label={'Sửa ' + s.name} icon={Edit3} onClick={() => setPerson(s)} />
                  ) : (
                    s.id === c.user.id && (
                      <Button size="sm" onClick={c.changePassword}>
                        Đổi mật khẩu
                      </Button>
                    )
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Panel>
  );
}
