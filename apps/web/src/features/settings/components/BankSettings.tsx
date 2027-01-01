import { type Shop } from '#shared/model';
import { useCafe } from '@/shared/session/cafe-context';
import { Banner } from '@/shared/ui/Feedback';
import { Input, Select } from '@/shared/ui/Fields';
import { Panel } from '@/shared/ui/Layout';
import { Chip } from '@/shared/ui/Status';
import { Landmark } from 'lucide-react';

type Props = {
  demo: boolean;
  s: Shop;
  set: (next: Shop) => void;
  banks: { bin: string; name: string }[] | undefined;
};

export function BankSettings({ demo, s, set, banks }: Props) {
  const c = useCafe();
  return (
    <Panel
      title={
        <>
          <Landmark size={19} />
          Chuyển khoản VietQR
        </>
      }
      extra={
        <Chip tone={c.sepay ? 'green' : 'gray'}>{c.sepay ? 'SePay đã cấu hình' : 'Chưa có SePay'}</Chip>
      }
    >
      <div className="stack">
        {demo ? (
          <Banner tone="blue">
            Quán mẫu không nhận tiền thật. Thiết lập tài khoản trong quán chính thức.
          </Banner>
        ) : (
          <p className="sub">
            Sinh mã QR theo giá trị từng đơn. Kiểm tra chính xác người thụ hưởng trước khi nhận thanh
            toán.
          </p>
        )}
        <Select
          disabled={demo}
          label="Ngân hàng"
          value={s.bank_bin}
          onValue={(bank_bin) => set({ ...s, bank_bin })}
        >
          <option value="">Chưa cấu hình</option>
          {banks?.map((b) => (
            <option key={b.bin} value={b.bin}>
              {b.name} · {b.bin}
            </option>
          ))}
          {!banks && s.bank_bin && <option value={s.bank_bin}>{s.bank_bin}</option>}
        </Select>
        <Input
          disabled={demo}
          label="Số tài khoản"
          inputMode="numeric"
          value={s.bank_account}
          onValue={(bank_account) => set({ ...s, bank_account })}
        />
        <Input
          disabled={demo}
          label="Chủ tài khoản"
          value={s.bank_owner}
          onValue={(bank_owner) => set({ ...s, bank_owner })}
        />
        {!c.sepay && (
          <p className="sub">
            Chưa bật đối soát tự động. Thu ngân cần kiểm tra tiền thực nhận trước khi xác nhận.
          </p>
        )}
      </div>
    </Panel>
  );
}
