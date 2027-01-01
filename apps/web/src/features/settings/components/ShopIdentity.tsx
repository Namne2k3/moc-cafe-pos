import { type Shop } from '#shared/model';
import { Area, Input } from '@/shared/ui/Fields';
import { Panel } from '@/shared/ui/Layout';
import { Store } from 'lucide-react';

type Props = { s: Shop; set: (next: Shop) => void };

export function ShopIdentity({ s, set }: Props) {
  return (
    <Panel
      title={
        <>
          <Store size={19} />
          Thông tin quán
        </>
      }
    >
      <div className="stack">
        <Input
          required
          label="Tên quán"
          maxLength={100}
          value={s.name}
          onValue={(name) => set({ ...s, name })}
        />
        <Input
          label="Địa chỉ"
          maxLength={250}
          value={s.address}
          onValue={(address) => set({ ...s, address })}
        />
        <div className="grid2">
          <Input
            label="Số điện thoại"
            maxLength={25}
            value={s.phone}
            onValue={(phone) => set({ ...s, phone })}
          />
          <Input
            label="Mã số thuế"
            maxLength={30}
            value={s.tax_code}
            onValue={(tax_code) => set({ ...s, tax_code })}
          />
        </div>
        <Area
          label="Lời nhắn trên phiếu thanh toán"
          maxLength={250}
          value={s.footer}
          onValue={(footer) => set({ ...s, footer })}
        />
      </div>
    </Panel>
  );
}
