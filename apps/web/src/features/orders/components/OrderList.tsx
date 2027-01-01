import { type Order } from '#shared/model';
import { money, nameOf, stamp, time } from '@/shared/lib/format';
import { Empty } from '@/shared/ui/Feedback';
import { Chip, Paid, State } from '@/shared/ui/Status';
import { ChevronRight, ReceiptText } from 'lucide-react';

export function OrderList({
  rows,
  open,
  simple = false,
}: {
  rows: Order[];
  open: (o: Order) => void;
  simple?: boolean;
}) {
  if (!rows.length)
    return (
      <Empty icon={ReceiptText} title="Chưa có đơn hàng" sub="Các đơn phù hợp sẽ xuất hiện tại đây." />
    );
  return (
    <div className="table-wrap order-table-wrap">
      <table className="table moc-table order-table">
        <thead>
          <tr>
            <th>Mã đơn</th>
            <th>Thời gian</th>
            <th>Bàn / Loại</th>
            {!simple && (
              <>
                <th>Khách</th>
                <th>Món</th>
                <th>Pha chế</th>
              </>
            )}
            <th className="text-end">Tổng tiền</th>
            <th>{simple ? 'Trạng thái' : 'Thanh toán'}</th>
            {!simple && <th />}
          </tr>
        </thead>
        <tbody>
          {rows.map((o) => (
            <tr key={o.id} onClick={() => open(o)} className="clickable">
              <td>
                <button
                  className="order-link"
                  onClick={(e) => {
                    e.stopPropagation();
                    open(o);
                  }}
                >
                  #{o.number}
                </button>
                {!simple && o.source === 'qr' && <small className="tag-qr">QR</small>}
              </td>
              <td className="muted">{simple ? time(o.created_at) : stamp(o.created_at)}</td>
              <td>{nameOf(o)}</td>
              {!simple && (
                <>
                  <td>{o.customer_name || o.guest || 'Khách lẻ'}</td>
                  <td>{o.items.reduce((s, i) => s + i.qty, 0)}</td>
                  <td>
                    <State value={o.state} />
                  </td>
                </>
              )}
              <td className="text-end">
                <strong className="num">{money(o.total)}</strong>
              </td>
              <td>
                {o.state === 'cancelled' && o.payment === 'unpaid' ? (
                  <Chip tone="gray">Đã hủy</Chip>
                ) : o.state === 'pending' ? (
                  <State value="pending" />
                ) : (
                  <Paid value={o.payment} />
                )}
              </td>
              {!simple && (
                <td>
                  <ChevronRight size={16} />
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
