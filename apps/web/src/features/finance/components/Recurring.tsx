import { dateVN } from '#shared/domain';
import { type ExpenseRule } from '#shared/model';
import { financeApi } from '@/features/finance/api/finance.api';
import { useAction } from '@/shared/hooks/useAction';
import { Banner } from '@/shared/ui/Feedback';
import { CheckBox, Input, NumberField } from '@/shared/ui/Fields';
import { Form, FormActions } from '@/shared/ui/Form';
import { Modal } from '@/shared/ui/Modal';
import { type Close } from '@/shared/ui/types';
import { useState } from 'react';
import { Category } from './Category';

export function Recurring({ row, onClose }: { row?: ExpenseRule } & Close) {
  const [form, set] = useState(
    row || { category: '', label: '', amount: 0, due_day: 5, starts_on: dateVN(), active: true },
  );
  const { busy, run } = useAction();
  return (
    <Modal size="sm" title="Khoản chi định kỳ" onClose={onClose}>
      <Form
        submit={async () => {
          if (await run(financeApi.rule, form, 'Đã lưu khoản định kỳ')) onClose();
        }}
      >
        <Input
          label="Tên khoản chi"
          required
          value={form.label}
          onValue={(label) => set({ ...form, label })}
          placeholder="Ví dụ, Internet"
        />
        <Category value={form.category} set={(category) => set({ ...form, category })} />
        <NumberField
          label="Số tiền mỗi tháng (₫)"
          min={1}
          value={form.amount}
          onValue={(amount) => set({ ...form, amount })}
        />
        <div className="grid2">
          <NumberField
            label="Ngày đến hạn"
            min={1}
            max={31}
            value={form.due_day}
            onValue={(due_day) => set({ ...form, due_day })}
          />
          <Input
            label="Bắt đầu từ"
            value={form.starts_on}
            min="2020-01-01"
            required
            type="date"
            onValue={(starts_on) => set({ ...form, starts_on })}
          />
        </div>
        <CheckBox checked={form.active} onValue={(active) => set({ ...form, active })}>
          Tự tạo khoản phải trả hằng tháng
        </CheckBox>
        <Banner tone="blue">
          Tháng ngắn sẽ lấy ngày cuối tháng. Khoản đã tạo giữ nguyên. Chỉ ghi giảm tiền khi bạn xác nhận
          đã trả.
        </Banner>
        <FormActions onClose={onClose} busy={busy} />
      </Form>
    </Modal>
  );
}
