import type { Purchase } from '#shared/model';
import { fullDate, money, stamp } from '@/shared/lib/format';
import { IconButton } from '@/shared/ui/Button';
import { Chip } from '@/shared/ui/Status';
import { ArrowRight } from 'lucide-react';
import { type Sheet } from '../types/inventory-sheet';

type Props = { purchases: Purchase[]; show: (next: Sheet) => void };

export function PurchasesTable({ purchases, show }: Props) {
  return (
    <div className="table-wrap">
      <table className="table moc-table">
        <thead>
          <tr>
            <th>Phiếu</th>
            <th>Nhà cung cấp</th>
            <th>Ngày tạo</th>
            <th>Tổng cộng</th>
            <th>Hạn trả</th>
            <th>Trạng thái</th>
            <th />
          </tr>
        </thead>
        <tbody>
          {purchases.map((p) => (
            <tr key={p.id} className="clickable" onClick={() => show({ kind: 'receipt', purchase: p })}>
              <td>
                <strong>#{p.number}</strong>
              </td>
              <td>{p.supplier_name || '—'}</td>
              <td>{stamp(p.created_at)}</td>
              <td>{money(p.total)}</td>
              <td>{p.due_on && !p.paid_at ? fullDate(p.due_on) : '—'}</td>
              <td>
                <Chip tone={p.paid_at ? 'green' : p.state === 'received' ? 'amber' : 'gray'}>
                  {p.state === 'draft'
                    ? p.estimated
                      ? 'Dự trù'
                      : 'Nháp'
                    : p.state === 'cancelled'
                      ? 'Đã hủy'
                      : p.paid_at
                        ? 'Đã trả'
                        : 'Chưa trả'}
                </Chip>
              </td>
              <td>
                <IconButton label="Mở phiếu" icon={ArrowRight} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
