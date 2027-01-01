import { type Shop } from '#shared/model';
import { CheckBox, Select } from '@/shared/ui/Fields';
import { Panel } from '@/shared/ui/Layout';
import { BookOpen } from 'lucide-react';

const times = Array.from({ length: 49 }, (_, i) => (
  <option key={i} value={i * 30}>
    {String(Math.floor(i / 2)).padStart(2, '0')}:{i % 2 ? '30' : '00'}
  </option>
));

type Props = { s: Shop; set: (next: Shop) => void };

export function BookingSettings({ s, set }: Props) {
  return (
    <Panel
      title={
        <>
          <BookOpen size={19} />
          Đặt bàn trực tuyến
        </>
      }
    >
      <div className="stack">
        <CheckBox
          checked={s.booking_enabled}
          onValue={(booking_enabled) => set({ ...s, booking_enabled })}
        >
          Cho khách đặt chỗ và tự chọn khung giờ còn bàn
        </CheckBox>
        {s.booking_enabled && (
          <>
            <div className="grid2">
              <Select
                label="Bắt đầu nhận khách"
                value={s.booking_open}
                onValue={(v) => set({ ...s, booking_open: +v })}
              >
                {times.slice(0, -1)}
              </Select>
              <Select
                label="Kết thúc đón khách"
                value={s.booking_close}
                onValue={(v) => set({ ...s, booking_close: +v })}
              >
                {times.slice(1)}
              </Select>
            </div>
            <Select
              label="Thời gian giữ mỗi lượt"
              value={s.booking_duration}
              onValue={(v) => set({ ...s, booking_duration: +v })}
            >
              {[30, 60, 90, 120, 150, 180, 210, 240].map((v) => (
                <option key={v} value={v}>
                  {v} phút
                </option>
              ))}
            </Select>
            <p className="sub">
              Đặt trước từ 30 phút đến 30 ngày cho nhóm 1–12 người. Hệ thống tự xếp bàn phù hợp. Sau khi
              lưu, lấy liên kết ở mục Kết nối.
            </p>
          </>
        )}
      </div>
    </Panel>
  );
}
