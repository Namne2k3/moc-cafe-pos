import { type Table, type TicketPage, type Reservation } from '#shared/model';

import { money, stamp } from '@/shared/lib/format';
import { Chip } from '@/shared/ui/Status';
import { Armchair, ChevronRight } from 'lucide-react';

type Props = {
  tables: Table[];
  area: string;
  active: TicketPage;
  upcoming: Reservation[];
  select: (value: string | null) => void;
};

export function TableGrid({ tables, area, active, upcoming, select }: Props) {
  return (
    <div className="table-grid">
      {tables
        .filter((t) => !area || t.area === area)
        .map((t) => {
          const orders = active.orders.filter((o) => o.table_id === t.id);
          const booked = upcoming.find((r) => r.table_id === t.id);
          const occupied = orders.length > 0 || booked?.state === 'arrived';
          const due = orders.filter((o) => o.payment === 'unpaid').reduce((s, o) => s + o.total, 0);
          return (
            <button
              key={t.id}
              className={'table-tile ' + (occupied ? 'occupied' : '') + (t.active ? '' : ' inactive')}
              onClick={() => select(t.id)}
            >
              <div className="row-flex">
                <span className="table-icon">
                  <Armchair size={22} />
                </span>
                <Chip tone={!t.active ? 'gray' : occupied ? 'green' : booked ? 'amber' : 'gray'} dot>
                  {!t.active ? 'Đã ẩn' : occupied ? 'Có khách' : booked ? 'Có lịch đặt' : 'Bàn trống'}
                </Chip>
              </div>
              <div>
                <h2>{t.name}</h2>
                <div className="sub">
                  {t.area} · {t.seats} chỗ
                </div>
              </div>
              <div className="table-summary">
                {orders.length ? (
                  <>
                    <b>{orders.length} đơn</b>
                    <strong>{due ? money(due) : 'Đã thu'}</strong>
                  </>
                ) : booked ? (
                  <span>
                    {booked.name} · {stamp(booked.starts_at)}
                  </span>
                ) : (
                  <span>
                    {t.active ? 'Mở bàn' : 'Chỉnh sửa'} <ChevronRight size={15} />
                  </span>
                )}
              </div>
            </button>
          );
        })}
    </div>
  );
}
