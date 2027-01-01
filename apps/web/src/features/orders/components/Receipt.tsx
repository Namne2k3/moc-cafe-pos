import { optionName } from '#shared/domain';
import { methods, type Order, type Shop } from '#shared/model';
import { fullDate, money, nameOf, num, time } from '@/shared/lib/format';

export function Receipt({ o, shop, kitchen = false }: { o: Order; shop: Shop; kitchen?: boolean }) {
  return (
    <div className="paper-slip">
      <h2>{shop.name}</h2>
      <p>{shop.address}</p>
      <p>{shop.phone}</p>
      <h3>
        {kitchen
          ? 'PHIẾU PHA CHẾ'
          : o.payment === 'refunded'
            ? 'PHIẾU HOÀN TIỀN'
            : o.payment === 'paid'
              ? 'PHIẾU THANH TOÁN'
              : o.state === 'cancelled'
                ? 'ĐƠN ĐÃ HỦY'
                : 'PHIẾU TẠM TÍNH'}
      </h3>
      <strong>
        #{o.number} · {nameOf(o)}
      </strong>
      <p>
        {fullDate(o.created_at)} · {time(o.created_at)} · {o.creator}
      </p>
      <hr />
      {o.items.map((l, i) => (
        <div key={i} className="slip-row">
          <div>
            {l.qty} × {l.name} {optionName(l)}
            {l.note && <p>↳ {l.note}</p>}
          </div>
          {!kitchen && <b>{num(l.qty * l.price)}</b>}
        </div>
      ))}
      {o.note && <p>Ghi chú · {o.note}</p>}
      <hr />
      {!kitchen && (
        <>
          <div className="slip-row">
            Tạm tính <b>{num(o.subtotal)}</b>
          </div>
          {!!o.discount && (
            <div className="slip-row">
              Giảm giá <b>-{num(o.discount)}</b>
            </div>
          )}
          <div className="slip-row">
            <b>TỔNG CỘNG</b>
            <b>{money(o.total)}</b>
          </div>
          {o.payments.map((p, i) => (
            <div key={i} className="slip-row">
              {methods[p.method]}
              <b>{num(p.amount)}</b>
            </div>
          ))}
          {o.payments.some((p) => (p.tendered || 0) > p.amount && p.amount > 0) && (
            <div className="slip-row">
              Trả lại
              <b>
                {money(o.payments.reduce((s, p) => s + (p.tendered ? p.tendered - p.amount : 0), 0))}
              </b>
            </div>
          )}
          {!!o.points_earned && o.payment === 'paid' && <p>Tích {o.points_earned} điểm</p>}
          <p>{shop.footer}</p>
          <small>Phiếu nội bộ · Không thay thế hóa đơn điện tử</small>
        </>
      )}
    </div>
  );
}
