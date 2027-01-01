import { optionName } from '#shared/domain';
import { type Order } from '#shared/model';
import { nextOrderState } from '#shared/order-state';
import { ordersApi } from '@/features/orders/api/orders.api';
import { nextText } from '@/features/orders/lib/kitchen-states';
import { useAction } from '@/shared/hooks/useAction';
import { nameOf, relative, time } from '@/shared/lib/format';
import { useCafe } from '@/shared/session/cafe-context';
import { Button } from '@/shared/ui/Button';
import { Panel } from '@/shared/ui/Layout';
import { ArrowRight, Clock3 } from 'lucide-react';

export function KitchenCard({
  order: o,
  onClick,
  now,
}: {
  order: Order;
  onClick: () => void;
  now: number;
}) {
  const c = useCafe();
  const { run, busy } = useAction();
  const next = nextOrderState[o.state];
  const late = now - Date.parse(o.accepted_at || o.created_at) > 600000 && o.state !== 'ready';
  return (
    <Panel className={'kitchen-card' + (late ? ' late' : '')}>
      <div className="row-flex">
        <button className="order-link" onClick={onClick}>
          #{o.number} · {nameOf(o)}
        </button>
        <span className={'time-tag ' + (late ? 'red-text' : '')}>
          <Clock3 size={14} />
          {relative(o.accepted_at || o.created_at, now)}
        </span>
      </div>
      {o.guest && <div className="sub">{o.guest}</div>}
      <div className="kitchen-lines">
        {o.items.map((l, i) => (
          <div key={i}>
            <b>{l.qty}×</b>
            <div>
              <strong>
                {l.name}
                {optionName(l) ? ' · ' + optionName(l) : ''}
              </strong>
              {l.note && <div className="line-note">{l.note}</div>}
            </div>
          </div>
        ))}
      </div>
      {o.note && <div className="line-note">{o.note}</div>}
      <div className="row-flex">
        <span className="sub">{time(o.created_at)}</span>
        {next && (o.state === 'ready' || c.user.role !== 'server') && (
          <Button
            variant={o.state === 'queued' ? 'green' : 'tinted'}
            busy={busy}
            onClick={() =>
              void run(ordersApi.advance(o.id), { state: next }, 'Đã cập nhật #' + o.number)
            }
          >
            {nextText[o.state]}
            <ArrowRight size={16} />
          </Button>
        )}
      </div>
    </Panel>
  );
}
