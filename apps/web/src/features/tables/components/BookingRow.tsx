import { reservationStates, type Reservation } from '#shared/model';
import { tablesApi } from '@/features/tables/api/tables.api';
import { useAction } from '@/shared/hooks/useAction';
import { stamp, time } from '@/shared/lib/format';
import { Button, IconButton } from '@/shared/ui/Button';
import { Confirm } from '@/shared/ui/Modal';
import { Chip } from '@/shared/ui/Status';
import { Check, Edit3, X } from 'lucide-react';
import { useState } from 'react';

export function BookingRow({ r, edit }: { r: Reservation; edit: () => void }) {
  const { run, busy } = useAction();
  const [cancel, set] = useState(false);
  const change = (state: Exclude<Reservation['state'], 'booked'>) =>
    run(tablesApi.changeStatus(r.id), { state }, 'Đã cập nhật lịch đặt');
  return (
    <div className="booking-item">
      <div>
        <strong>
          {r.name} · {r.table_name}
        </strong>
        {r.online && <small className="tag-qr">Trực tuyến</small>}
        <p className="sub">
          {r.phone} · {r.guests} khách
        </p>
      </div>
      <div>
        <strong>
          {stamp(r.starts_at)} – {time(r.ends_at)}
        </strong>
        <div className="sub">{r.note}</div>
      </div>
      <Chip tone={r.state === 'booked' ? 'amber' : r.state === 'arrived' ? 'green' : 'gray'}>
        {reservationStates[r.state]}
      </Chip>
      <div className="chip-row">
        {r.state === 'booked' && (
          <>
            <Button
              size="sm"
              variant="tinted"
              icon={Check}
              busy={busy}
              onClick={() => void change('arrived')}
            >
              Khách đến
            </Button>
            <IconButton icon={Edit3} size="sm" label="Sửa lịch" onClick={edit} />
            <IconButton icon={X} size="sm" label="Hủy lịch" onClick={() => set(true)} />
          </>
        )}
        {r.state === 'arrived' && (
          <Button size="sm" variant="tinted" onClick={() => void change('done')} busy={busy}>
            Khách rời bàn
          </Button>
        )}
      </div>
      {cancel && (
        <Confirm
          title="Hủy lịch đặt bàn?"
          onClose={() => set(false)}
          busy={busy}
          action="Hủy lịch"
          danger
          accept={async () => {
            if (await change('cancelled')) set(false);
          }}
        >
          {r.name} · {r.table_name} · {stamp(r.starts_at)}
        </Confirm>
      )}
    </div>
  );
}
