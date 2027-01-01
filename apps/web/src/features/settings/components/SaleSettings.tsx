import { type Shop } from '#shared/model';
import { Banner } from '@/shared/ui/Feedback';
import { CheckBox, NumberField, Select } from '@/shared/ui/Fields';
import { Panel } from '@/shared/ui/Layout';
import { QrCode } from 'lucide-react';

type Props = { s: Shop; set: (next: Shop) => void };

export function SaleSettings({ s, set }: Props) {
  return (
    <Panel
      title={
        <>
          <QrCode size={19} />
          Gọi món & vận hành
        </>
      }
    >
      <div className="stack">
        <Select
          label="Khi khách gọi món từ QR"
          value={s.qr_mode}
          onValue={(v) => set({ ...s, qr_mode: v as Shop['qr_mode'] })}
        >
          <option value="review">Chờ nhân viên duyệt</option>
          <option value="auto">Tự động gửi pha chế và trừ kho</option>
          <option value="off">Tạm ngừng nhận đơn</option>
        </Select>
        {s.qr_mode === 'auto' && (
          <Banner>
            Ai còn giữ đường dẫn QR đều có thể gửi đơn khi quán mở ca. Đổi mã nếu bị phát tán.
          </Banner>
        )}
        <NumberField
          label="Số ngày dự phòng nguyên liệu"
          min={1}
          max={30}
          value={s.low_days}
          onValue={(low_days) => set({ ...s, low_days })}
          hint="Cảnh báo khi tồn xuống dưới ngưỡng tối thiểu hoặc dự báo sử dụng theo số ngày này."
        />
        <CheckBox checked={s.auto_restock} onValue={(auto_restock) => set({ ...s, auto_restock })}>
          Lập phiếu mua nháp theo nhà cung cấp khi chốt ca
        </CheckBox>
        <p className="sub">
          Tự trừ số lượng đang có trong các phiếu nháp. Quản lý duyệt giá và hàng thực nhận trước khi
          nhập kho.
        </p>
        <div className="grid2">
          <NumberField
            label="Số tiền tích 1 điểm (₫)"
            min={1000}
            max={100000000}
            value={s.earn_every}
            onValue={(earn_every) => set({ ...s, earn_every })}
          />
          <NumberField
            label="Giá trị 1 điểm (₫)"
            max={1000000}
            value={s.point_value}
            onValue={(point_value) => set({ ...s, point_value })}
            hint="Nhập 0 để tắt đổi điểm"
          />
        </div>
      </div>
    </Panel>
  );
}
