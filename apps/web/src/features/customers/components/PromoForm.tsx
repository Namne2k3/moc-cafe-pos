import { addDays, dateVN } from '#shared/domain';
import type { Promotion } from '#shared/model';
import { customersApi } from '@/features/customers/api/customers.api';
import { useAction } from '@/shared/hooks/useAction';
import { CheckBox, Input, NumberField, Select } from '@/shared/ui/Fields';
import { Form, FormActions } from '@/shared/ui/Form';
import { Modal } from '@/shared/ui/Modal';
import { type Close } from '@/shared/ui/types';
import { useState } from 'react';

export function PromoForm({ promotion: p, onClose }: { promotion?: Promotion } & Close) {
  const [form, set] = useState(
    p || {
      code: '',
      kind: 'percent' as Promotion['kind'],
      value: 10,
      min_total: 0,
      max_discount: 0,
      quota: 0,
      starts_on: dateVN(),
      ends_on: addDays(dateVN(), 30),
      active: true,
    },
  );
  const { run, busy } = useAction();
  return (
    <Modal title={p ? 'Sửa mã ưu đãi' : 'Tạo mã ưu đãi'} onClose={onClose}>
      <Form
        submit={async () => {
          if (await run(customersApi.promotion, form, 'Đã lưu mã ưu đãi')) onClose();
        }}
      >
        <Input
          label="Mã ưu đãi"
          required
          value={form.code}
          onValue={(v) => set({ ...form, code: v.toUpperCase() })}
          placeholder="Ví dụ, CHAOMOC"
          pattern="[A-Za-z0-9_\-]{2,24}"
          maxLength={24}
          autoFocus
        />
        <div className="grid2">
          <Select
            label="Kiểu giảm"
            value={form.kind}
            onValue={(v) =>
              set({ ...form, kind: v as Promotion['kind'], value: v === 'percent' ? 10 : 10000 })
            }
          >
            <option value="percent">Theo phần trăm</option>
            <option value="amount">Theo số tiền</option>
          </Select>
          <NumberField
            label={form.kind === 'percent' ? 'Phần trăm (%)' : 'Số tiền (₫)'}
            value={form.value}
            onValue={(value) => set({ ...form, value })}
            min={1}
            max={form.kind === 'percent' ? 100 : 1000000000}
          />
          <NumberField
            label="Đơn tối thiểu (₫)"
            value={form.min_total}
            onValue={(min_total) => set({ ...form, min_total })}
          />
          <NumberField
            label="Giảm tối đa (₫)"
            value={form.max_discount}
            onValue={(max_discount) => set({ ...form, max_discount })}
            hint="0 để không giới hạn"
          />
          <Input
            label="Ngày bắt đầu"
            required
            type="date"
            value={form.starts_on}
            onValue={(starts_on) => set({ ...form, starts_on })}
          />
          <Input
            label="Ngày kết thúc"
            required
            type="date"
            value={form.ends_on}
            min={form.starts_on}
            onValue={(ends_on) => set({ ...form, ends_on })}
          />
        </div>
        <NumberField
          label="Giới hạn lượt dùng"
          value={form.quota}
          onValue={(quota) => set({ ...form, quota })}
          hint="0 để không giới hạn"
        />
        <CheckBox checked={form.active} onValue={(active) => set({ ...form, active })}>
          Bật mã ưu đãi
        </CheckBox>
        <FormActions label="Lưu mã" busy={busy} onClose={onClose} />
      </Form>
    </Modal>
  );
}
