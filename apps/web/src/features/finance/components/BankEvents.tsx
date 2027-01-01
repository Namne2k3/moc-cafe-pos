import { type Ledger, type BankEvent } from '#shared/model';

import { money, stamp } from '@/shared/lib/format';
import { useCafe } from '@/shared/session/cafe-context';
import { Button } from '@/shared/ui/Button';
import { Empty } from '@/shared/ui/Feedback';
import { Panel } from '@/shared/ui/Layout';
import { Chip } from '@/shared/ui/Status';
import { Landmark } from 'lucide-react';

type Props = { d: Ledger; resolve: (value: BankEvent | undefined) => void };

export function BankEvents({ d, resolve }: Props) {
  const c = useCafe();
  return (
    <Panel
      title="Chuyển khoản qua SePay"
      extra={
        <Chip dot tone={c.sepay ? 'green' : 'gray'}>
          {c.sepay ? 'Đã cấu hình' : 'Chưa cấu hình'}
        </Chip>
      }
    >
      {!d.bank.length ? (
        <Empty
          title="Chưa có giao dịch từ ngân hàng"
          icon={Landmark}
          sub="Sau khi cấu hình webhook, các khoản vào tài khoản sẽ được đối chiếu theo mã đơn và số tiền."
        />
      ) : (
        <div className="table-wrap">
          <table className="table moc-table">
            <thead>
              <tr>
                <th>Giao dịch</th>
                <th>Mã chuyển khoản</th>
                <th>Số tiền</th>
                <th>Khớp đơn</th>
                <th>Trạng thái</th>
                <th>Ghi chú</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {d.bank.map((e) => (
                <tr key={e.external_id}>
                  <td>
                    #{e.external_id}
                    <div className="sub">{stamp(e.created_at)}</div>
                  </td>
                  <td>{e.reference || '—'}</td>
                  <td>{money(e.amount)}</td>
                  <td>{e.number ? '#' + e.number : '—'}</td>
                  <td>
                    <Chip tone={e.state === 'unmatched' ? 'amber' : 'green'}>
                      {e.state === 'matched'
                        ? 'Đã khớp'
                        : e.state === 'unmatched'
                          ? 'Chưa khớp'
                          : 'Đã xử lý'}
                    </Chip>
                  </td>
                  <td className="wrap-text">{e.note}</td>
                  <td>
                    {e.state === 'unmatched' && (
                      <Button size="sm" onClick={() => resolve(e)}>
                        Đối soát
                      </Button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Panel>
  );
}
