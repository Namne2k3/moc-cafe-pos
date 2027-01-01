import { stockKinds, type Ingredient } from '#shared/model';
import { useMovements } from '@/features/inventory/hooks/useInventoryQueries';
import { money, num, stamp } from '@/shared/lib/format';
import { Button } from '@/shared/ui/Button';
import { Empty, Loading } from '@/shared/ui/Feedback';
import { Select } from '@/shared/ui/Fields';
import { Panel } from '@/shared/ui/Layout';
import { Chip } from '@/shared/ui/Status';
import { useState } from 'react';

export function Moves({ item }: { item?: Ingredient }) {
  const [cursor, set] = useState<number[]>([]);
  const [kind, filter] = useState('');
  const { data, error } = useMovements(item?.id, kind, cursor.at(-1));
  return (
    <Panel
      title="Lịch sử kho"
      extra={
        <Select
          aria-label="Loại biến động"
          value={kind}
          onValue={(v) => {
            filter(v);
            set([]);
          }}
        >
          <option value="">Mọi loại</option>
          {Object.entries(stockKinds).map(([k, v]) => (
            <option key={k} value={k}>
              {v}
            </option>
          ))}
        </Select>
      }
    >
      {!data ? (
        <Loading short error={error} />
      ) : !data.length ? (
        <Empty title="Chưa có biến động" />
      ) : (
        <div className="table-wrap">
          <table className="table moc-table">
            <thead>
              <tr>
                <th>Thời gian</th>
                <th>Nguyên liệu</th>
                <th>Nghiệp vụ</th>
                <th>Thay đổi</th>
                <th>Giá vốn</th>
                <th>Ghi chú</th>
                <th>Nhân viên</th>
              </tr>
            </thead>
            <tbody>
              {data.map((m) => (
                <tr key={m.id}>
                  <td>{stamp(m.created_at)}</td>
                  <td>{m.name}</td>
                  <td>
                    {stockKinds[m.kind]} {m.order_number ? '#' + m.order_number : ''}
                  </td>
                  <td>
                    <Chip tone={m.qty > 0 ? 'green' : 'amber'}>
                      {m.qty > 0 ? '+' : ''}
                      {num(m.qty)} {m.unit}
                    </Chip>
                  </td>
                  <td>{money(m.cost)}</td>
                  <td>{m.note}</td>
                  <td>{m.actor}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {(!!cursor.length || data?.length === 100) && (
        <div className="pager">
          <Button size="sm" disabled={!cursor.length} onClick={() => set(cursor.slice(0, -1))}>
            Mới hơn
          </Button>
          <Button
            size="sm"
            disabled={data?.length !== 100}
            onClick={() => data?.length && set([...cursor, data.at(-1)!.id])}
          >
            Cũ hơn
          </Button>
        </div>
      )}
    </Panel>
  );
}
