import { type Shop } from '#shared/model';
import { useCafe } from '@/shared/session/cafe-context';
import { Banner } from '@/shared/ui/Feedback';
import { CheckBox } from '@/shared/ui/Fields';
import { Panel } from '@/shared/ui/Layout';
import { Printer } from 'lucide-react';

type Props = { s: Shop; set: (next: Shop) => void };

export function OutputSettings({ s, set }: Props) {
  const c = useCafe();
  return (
    <Panel
      title={
        <>
          <Printer size={19} />
          In tự động & hóa đơn
        </>
      }
    >
      <div className="stack">
        {s.invoice_enabled && c.outputs.invoice && (
          <Banner tone="blue">Đích nhận hóa đơn · {c.outputs.invoice}</Banner>
        )}
        <CheckBox checked={s.print_kitchen} onValue={(print_kitchen) => set({ ...s, print_kitchen })}>
          In phiếu pha chế khi nhận đơn
        </CheckBox>
        <CheckBox checked={s.print_receipt} onValue={(print_receipt) => set({ ...s, print_receipt })}>
          In phiếu bán hàng khi thu tiền
        </CheckBox>
        <CheckBox
          checked={s.invoice_enabled}
          onValue={(invoice_enabled) => set({ ...s, invoice_enabled })}
        >
          Gửi yêu cầu hóa đơn điện tử khi thanh toán
        </CheckBox>
        {((!c.invoices && s.invoice_enabled) ||
          (!c.outputs.kitchen && s.print_kitchen) ||
          (!c.outputs.receipt && s.print_receipt)) && (
          <Banner>Cầu nối tương ứng chưa sẵn sàng. Tác vụ được giữ ở trạng thái chờ cấu hình.</Banner>
        )}
        <p className="sub">
          Phiếu nội bộ in từ trình duyệt không thay thế hóa đơn điện tử. Kiểm tra mã tiếp nhận và chứng
          từ tại nhà cung cấp.
        </p>
      </div>
    </Panel>
  );
}
