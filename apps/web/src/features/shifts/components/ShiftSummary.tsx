import { type Shift } from '#shared/model';
import { money, stamp } from '@/shared/lib/format';
import { SummaryRow } from '@/shared/ui/Layout';

export function ShiftSummary({ s }: { s: Shift }) {
  return (
    <div className="stack tight">
      <SummaryRow label="Mở ca">
        {s.opener} · {stamp(s.opened_at)}
      </SummaryRow>
      {s.closed_at && (
        <SummaryRow label="Chốt ca">
          {s.closer} · {stamp(s.closed_at)}
        </SummaryRow>
      )}
      <hr />
      <SummaryRow label="Đầu ca">{money(s.opening_cash)}</SummaryRow>
      <SummaryRow label="Bán tiền mặt sau hoàn">{money(s.cash)}</SummaryRow>
      <SummaryRow label="Nộp quỹ & thu khác">{money(s.inflow)}</SummaryRow>
      <SummaryRow label="Chi, rút quỹ & nhập kho">−{money(s.outflow)}</SummaryRow>
      <SummaryRow strong label="Két dự kiến">
        {money(s.expected_cash)}
      </SummaryRow>
      {s.counted_cash != null && (
        <>
          <SummaryRow label="Thực đếm">{money(s.counted_cash)}</SummaryRow>
          <SummaryRow label="Chênh lệch">{money(s.counted_cash - s.expected_cash)}</SummaryRow>
        </>
      )}
      <hr />
      <SummaryRow label="Chuyển khoản">{money(s.transfer)}</SummaryRow>
      <SummaryRow label="Thẻ">{money(s.card)}</SummaryRow>
      <SummaryRow label={'Thực thu · ' + s.tickets + ' đơn'}>
        {money(s.cash + s.transfer + s.card)}
      </SummaryRow>
      {s.note && <p className="sub">{s.note}</p>}
    </div>
  );
}
