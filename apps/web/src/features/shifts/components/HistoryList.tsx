import { type Shift } from '#shared/model';
import { useShifts } from '@/features/shifts/hooks/useShiftsQueries';
import { download, printPage } from '@/shared/lib/files';
import { fullDate, money, num, stamp } from '@/shared/lib/format';
import { useCafe } from '@/shared/session/cafe-context';
import { Button, IconButton } from '@/shared/ui/Button';
import { ExportBtn } from '@/shared/ui/ExportBtn';
import { Empty, Loading } from '@/shared/ui/Feedback';
import { Panel } from '@/shared/ui/Layout';
import { Modal } from '@/shared/ui/Modal';
import { Pager } from '@/shared/ui/Navigation';
import { PrintArea } from '@/shared/ui/PrintArea';
import { Chip } from '@/shared/ui/Status';
import { ChevronRight, Printer } from 'lucide-react';
import { useState } from 'react';
import { ShiftSummary } from './ShiftSummary';

export function HistoryList() {
  const [offset, setOffset] = useState(0);
  const { data, error } = useShifts(offset);
  const [selected, set] = useState<Shift>();
  const { shop } = useCafe();
  if (!data) return <Loading error={error} />;
  return (
    <Panel
      title="Lịch sử bàn giao"
      extra={
        <ExportBtn
          onClick={() =>
            download('lich-su-ca', [
              [
                'Mở',
                'Đóng',
                'Người mở',
                'Người chốt',
                'Tiền đầu',
                'Dự kiến',
                'Thực đếm',
                'Tiền mặt',
                'Chuyển khoản',
                'Thẻ',
                'Ghi chú',
              ],
              ...data.map((s) => [
                s.opened_at,
                s.closed_at,
                s.opener,
                s.closer,
                s.opening_cash,
                s.expected_cash,
                s.counted_cash,
                s.cash,
                s.transfer,
                s.card,
                s.note,
              ]),
            ])
          }
        />
      }
    >
      {data.length ? (
        <div className="table-wrap">
          <table className="table moc-table">
            <thead>
              <tr>
                <th>Thời gian</th>
                <th>Người mở</th>
                <th>Số đơn</th>
                <th>Thực thu</th>
                <th>Dự kiến</th>
                <th>Thực đếm</th>
                <th>Chênh lệch</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {data.map((s) => (
                <tr className="clickable" onClick={() => set(s)} key={s.id}>
                  <td>
                    {stamp(s.opened_at)}
                    <div className="sub">{s.closed_at ? 'Đến ' + stamp(s.closed_at) : 'Đang mở'}</div>
                  </td>
                  <td>{s.opener}</td>
                  <td>{num(s.tickets)}</td>
                  <td>{money(s.cash + s.transfer + s.card)}</td>
                  <td>{money(s.expected_cash)}</td>
                  <td>{s.counted_cash != null ? money(s.counted_cash) : '—'}</td>
                  <td>
                    {s.counted_cash != null ? (
                      <Chip tone={s.counted_cash === s.expected_cash ? 'green' : 'red'}>
                        {money(s.counted_cash - s.expected_cash)}
                      </Chip>
                    ) : (
                      '—'
                    )}
                  </td>
                  <td>
                    <IconButton label="Chi tiết ca" icon={ChevronRight} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <Empty title="Chưa có ca" />
      )}
      <Pager count={data.length} limit={40} offset={offset} setOffset={setOffset} />
      {selected && (
        <Modal
          title="Bàn giao ca"
          onClose={() => set(undefined)}
          footer={
            <Button icon={Printer} onClick={printPage}>
              In bàn giao
            </Button>
          }
        >
          <ShiftSummary s={selected} />
          <PrintArea>
            <div className="paper-slip">
              <h2>{shop.name}</h2>
              <h3>Bàn giao ca · {fullDate(selected.opened_at)}</h3>
              <ShiftSummary s={selected} />
            </div>
          </PrintArea>
        </Modal>
      )}
    </Panel>
  );
}
