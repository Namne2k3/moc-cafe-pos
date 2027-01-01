import { dateVN } from '#shared/domain';
import type { Customer } from '#shared/model';
import type { Cart } from '@/features/cart/hooks/useCart';
import { usePromotions } from '@/features/customers/hooks/useCustomersQueries';
import { ordersApi } from '@/features/orders/api/orders.api';
import { useAction } from '@/shared/hooks/useAction';
import { notify } from '@/shared/lib/notify';
import { useCafe } from '@/shared/session/cafe-context';
import { useState } from 'react';
import { priceCart } from '../lib/price-cart';

export function useRegister(cart: Cart, close: () => void) {
  const { shop, shift, till } = useCafe();
  const { data: promos } = usePromotions(till);
  const { draft, subtotal, qty } = cart;
  const [member, setMember] = useState<Customer | null>(null);
  const [promo, setPromo] = useState(''),
    [points, setPoints] = useState(0);
  const [ticket, setTicket] = useState<{ id: string; pay: boolean } | null>(null);
  const { run, busy } = useAction();
  const pricing = priceCart({
    promos: promos ?? [],
    today: dateVN(),
    promo,
    subtotal,
    points,
    balance: member?.points ?? 0,
    pointValue: shop.point_value,
  });
  const { offer, used, total } = pricing;
  const cannotSend =
    !qty || busy || cart.invalid || !shift || (draft.service === 'table' && !draft.table_id);
  const reset = () => {
    cart.reset();
    setMember(null);
    setPromo('');
    setPoints(0);
    close();
  };
  const create = async (pay: boolean) => {
    if (cannotSend) return;
    const result = await run(
      ordersApi.create,
      {
        items: draft.items,
        service: draft.service,
        table_id: draft.service === 'table' ? draft.table_id : null,
        note: draft.note,
        guest: draft.guest,
        customer_id: member?.id || null,
        promo_code: offer?.code || '',
        points_used: used,
        expected_total: total,
      },
      undefined,
      draft.key,
    );
    if (result) {
      reset();
      notify('Đã gửi đơn #' + result.number + ' đến quầy pha chế.');
      setTicket({ id: result.id, pay });
    }
  };
  return {
    ...pricing,
    member,
    selectMember: (customer: Customer | null) => {
      setMember(customer);
      setPoints(0);
    },
    promo,
    setPromo,
    setPoints,
    ticket,
    clearTicket: () => setTicket(null),
    busy,
    cannotSend,
    create,
    reset,
  };
}
