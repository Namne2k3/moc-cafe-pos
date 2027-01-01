import { type Order, methods } from '#shared/model';

import { money } from '@/shared/lib/format';
import { SummaryRow } from '@/shared/ui/Layout';

type Props = { o: Order };

export function OrderTotals({ o }: Props) {
  return (
    <div className="stack tight">
      <SummaryRow label="Tạm tính">{money(o.subtotal)}</SummaryRow>
      {!!o.discount && (
        <SummaryRow
          label={'Giảm giá ' + o.promo_code + (o.points_used ? ' · ' + o.points_used + ' điểm' : '')}
        >
          −{money(o.discount)}
        </SummaryRow>
      )}
      <SummaryRow label="Tổng cộng" strong>
        {money(o.total)}
      </SummaryRow>
      {o.payments?.map((p, i) => (
        <SummaryRow key={i} label={methods[p.method] + (p.external_id ? ' · SePay' : '')}>
          {money(p.amount)}
        </SummaryRow>
      ))}
      {o.payment === 'paid' && !!o.points_earned && (
        <SummaryRow label="Điểm đã cộng">+{o.points_earned}</SummaryRow>
      )}
    </div>
  );
}
