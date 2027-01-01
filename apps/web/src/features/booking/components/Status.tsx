import { reservationStates } from '#shared/model';
import { bookingApi } from '@/features/booking/api/booking.api';
import { useGuestReservation } from '@/features/booking/hooks/useBookingQueries';
import { useAction } from '@/shared/hooks/useAction';
import { fullDate, time } from '@/shared/lib/format';
import { notify } from '@/shared/lib/notify';
import { Button } from '@/shared/ui/Button';
import { Banner, Loading } from '@/shared/ui/Feedback';
import { SummaryRow } from '@/shared/ui/Layout';
import { Confirm } from '@/shared/ui/Modal';
import { CalendarCheck, CalendarDays, CheckCircle2, Clock3, Users } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { StoreHeader } from './StoreHeader';

export function Status({ token }: { token: string }) {
  const { data, error, refetch } = useGuestReservation(token);
  const { busy, run } = useAction();
  const [cancel, show] = useState(false);
  if (!data) return <Loading error={error} short />;
  const ok = data.state === 'booked';
  return (
    <>
      <StoreHeader store={data} />
      <div className="booking-content stack">
        <div className="booking-status">
          {ok && <CheckCircle2 size={30} />}
          <h2>{ok ? 'Đã giữ bàn cho bạn' : reservationStates[data.state]}</h2>
        </div>
        <SummaryRow
          label={
            <>
              <CalendarDays size={17} /> Ngày đến
            </>
          }
        >
          {fullDate(data.starts_at)}
        </SummaryRow>
        <SummaryRow
          label={
            <>
              <Clock3 size={17} /> Khung giờ
            </>
          }
        >
          {time(data.starts_at)} – {time(data.ends_at)}
        </SummaryRow>
        <SummaryRow
          label={
            <>
              <Users size={17} /> Số khách
            </>
          }
        >
          {data.guests} khách
        </SummaryRow>
        {ok && (
          <Banner tone="green">
            Giữ liên kết này để xem hoặc hủy lịch. Khi đến, hãy báo tên và số điện thoại đặt bàn với nhân
            viên.
          </Banner>
        )}
        <div className="actions">
          {data.cancellable && (
            <Button variant="danger-soft" onClick={() => show(true)}>
              Hủy đặt bàn
            </Button>
          )}
          {!ok && (
            <Link to="/dat-ban" className="btn b-green">
              <CalendarCheck size={17} />
              Đặt lịch mới
            </Link>
          )}
        </div>
        {cancel && (
          <Confirm
            title="Hủy đặt bàn?"
            action="Xác nhận hủy"
            danger
            busy={busy}
            onClose={() => show(false)}
            accept={async () => {
              if (await run(bookingApi.cancel(token), {})) {
                await refetch();
                show(false);
                notify('Đã hủy lịch đặt bàn');
              }
            }}
          >
            Bàn lúc {time(data.starts_at)} ngày {fullDate(data.starts_at)} sẽ được nhường cho khách khác.
          </Confirm>
        )}
      </div>
    </>
  );
}
