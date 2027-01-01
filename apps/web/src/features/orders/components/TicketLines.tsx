import { optionName } from '#shared/domain';
import { type Order } from '#shared/model';
import { money } from '@/shared/lib/format';
import { Photo } from '@/shared/ui/Photo';

export function TicketLines({ order: o, photos = true }: { order: Order; photos?: boolean }) {
  return (
    <div className="ticket-lines">
      {o.items.map((l, i) => (
        <div key={i} className="ticket-line">
          {photos && <Photo size={44} src={l.photo} />}
          <div className="grow">
            <strong>
              {l.name}
              {optionName(l) ? ' · ' + optionName(l) : ''}
            </strong>
            <div className="sub">
              {l.qty} × {money(l.price)}
            </div>
            {l.note && <div className="line-note">{l.note}</div>}
          </div>
          <b className="num">{money(l.qty * l.price)}</b>
        </div>
      ))}
    </div>
  );
}
