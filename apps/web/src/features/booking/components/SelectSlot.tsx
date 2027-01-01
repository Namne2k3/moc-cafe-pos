import { addDays, dateVN } from '#shared/domain';
import { bookingApi } from '@/features/booking/api/booking.api';
import { useBookingSlots } from '@/features/booking/hooks/useBookingQueries';
import { useAction } from '@/shared/hooks/useAction';
import { Button } from '@/shared/ui/Button';
import { Banner, Loading } from '@/shared/ui/Feedback';
import { Area, Input, Select } from '@/shared/ui/Fields';
import { Form } from '@/shared/ui/Form';
import { Chip } from '@/shared/ui/Status';
import { ArrowRight, Clock3 } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { StoreHeader } from './StoreHeader';

export function SelectSlot() {
  const [day, setDay] = useState(dateVN());
  const [guests, setCount] = useState(2);
  const [slot, select] = useState('');
  const [name, setName] = useState(''),
    [phone, setPhone] = useState(''),
    [note, setNote] = useState('');
  const navigate = useNavigate();
  const validDay = day >= dateVN() && day <= addDays(dateVN(), 30);
  const { data, error, refetch, isPlaceholderData } = useBookingSlots(validDay ? day : dateVN(), guests);
  const { busy, run } = useAction();
  const current = validDay && !isPlaceholderData && !error && data?.slots.includes(slot);
  async function book() {
    if (!day || !current || busy) return;
    const result = await run(bookingApi.create, {
      day,
      guests,
      time: slot,
      name,
      phone,
      note,
    });
    if (result) {
      navigate('/dat-ban/' + result.token, { replace: true });
    } else void refetch();
  }
  if (!data && !day)
    return (
      <div className="booking-content">
        <Button onClick={() => setDay(dateVN())}>Chọn ngày</Button>
      </div>
    );
  if (!data && !error) return <Loading short />;
  if (error && !data)
    return (
      <div className="booking-content stack">
        <Banner tone="red">{error.message}</Banner>
        <Button
          onClick={() => {
            setDay(dateVN());
            void refetch();
          }}
        >
          Tải lại
        </Button>
      </div>
    );
  if (!data) return null;
  return (
    <>
      <StoreHeader store={data} />
      <div className="booking-content">
        {data.enabled ? (
          <Form submit={book}>
            <div className="row-flex">
              <h2>Đặt bàn</h2>
              <Chip tone="green">
                <Clock3 size={14} /> {data.duration} phút
              </Chip>
            </div>
            {data.demo && <Banner tone="blue">Quán mẫu · Lịch đặt này chỉ để dùng thử.</Banner>}
            <div className="grid2">
              <Input
                type="date"
                label="Ngày đến"
                value={day}
                required
                min={dateVN()}
                max={addDays(dateVN(), 30)}
                onValue={(d) => {
                  setDay(d);
                  select('');
                }}
              />
              <Select
                label="Số khách"
                value={guests}
                onValue={(v) => {
                  setCount(+v);
                  select('');
                }}
              >
                {Array.from({ length: 12 }, (_, i) => (
                  <option key={i + 1} value={i + 1}>
                    {i + 1} khách
                  </option>
                ))}
              </Select>
            </div>
            <div className="stack tight">
              <strong>Giờ còn chỗ</strong>
              {!validDay ? (
                <Banner>Chọn một ngày từ hôm nay đến 30 ngày tới.</Banner>
              ) : isPlaceholderData ? (
                <div role="status" className="sub">
                  Đang tìm bàn trống…
                </div>
              ) : error ? (
                <Banner tone="red">
                  Chưa kiểm tra được bàn trống. <Button onClick={() => void refetch()}>Thử lại</Button>
                </Banner>
              ) : data.slots.length ? (
                <div className="booking-slots">
                  {data.slots.map((value) => (
                    <button
                      type="button"
                      key={value}
                      aria-pressed={slot === value}
                      onClick={() => select(value)}
                    >
                      {value}
                    </button>
                  ))}
                </div>
              ) : (
                <Banner>Chưa có bàn phù hợp. Bạn có thể chọn ngày hoặc số khách khác.</Banner>
              )}
              <span className="sub">Giờ Việt Nam · Đặt trước ít nhất 30 phút</span>
            </div>
            <div className="grid2">
              <Input
                label="Tên của bạn"
                autoComplete="name"
                value={name}
                maxLength={100}
                required
                onValue={setName}
              />
              <Input
                label="Số điện thoại"
                value={phone}
                autoComplete="tel"
                inputMode="tel"
                maxLength={24}
                required
                onValue={setPhone}
              />
            </div>
            <Area
              label="Lời nhắn cho quán"
              placeholder="Ví dụ, cần ghế trẻ em"
              value={note}
              maxLength={500}
              onValue={setNote}
            />
            <div className="sub">
              Quán dùng tên và số điện thoại để giữ chỗ và liên hệ về lịch đặt của bạn.
            </div>
            <Button variant="green" wide size="lg" type="submit" busy={busy} disabled={!day || !current}>
              Xác nhận đặt bàn{current ? ' lúc ' + slot : ''}
              <ArrowRight size={18} />
            </Button>
          </Form>
        ) : (
          <div className="stack">
            <h2>Đặt bàn</h2>
            <Banner>Quán đang tạm ngừng đặt bàn trực tuyến. Vui lòng liên hệ trực tiếp với quán.</Banner>
          </div>
        )}
      </div>
    </>
  );
}
