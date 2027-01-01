import { discountFor } from '#shared/domain';
import type { Promotion } from '#shared/model';

type Pricing = {
  promos: Promotion[];
  today: string;
  promo: string;
  subtotal: number;
  points: number;
  balance: number;
  pointValue: number;
};
export function priceCart({ promos, today, promo, subtotal, points, balance, pointValue }: Pricing) {
  const eligible = promos.filter(
    (p) => p.active && p.starts_on <= today && today <= p.ends_on && (!p.quota || p.uses < p.quota),
  );
  const offer = eligible.find((p) => p.code === promo && p.min_total <= subtotal);
  const discount = offer ? discountFor(offer, subtotal) : 0;
  const maxPoints = Math.max(
    0,
    Math.min(balance, pointValue ? Math.floor((subtotal - discount) / pointValue) : 0),
  );
  const used = Math.min(points, maxPoints);
  const reduction = discount + used * pointValue;
  const total = subtotal - reduction;
  return { eligible, offer, maxPoints, used, reduction, total };
}
