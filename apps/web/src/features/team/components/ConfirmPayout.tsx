import { teamApi } from '@/features/team/api/team.api';
import { useAction } from '@/shared/hooks/useAction';
import { fullDate, money, type Range } from '@/shared/lib/format';
import { useCafe } from '@/shared/session/cafe-context';
import { Banner } from '@/shared/ui/Feedback';
import { Area, CheckBox, Input, Select } from '@/shared/ui/Fields';
import { Form, FormActions } from '@/shared/ui/Form';
import { SummaryRow } from '@/shared/ui/Layout';
import { Modal } from '@/shared/ui/Modal';
import { type Close } from '@/shared/ui/types';
import { useState } from 'react';
import { duration, type Settlement } from '../lib/payroll';

export function ConfirmPayout({ rows, range, onClose }: { rows: Settlement; range: Range } & Close) {
  const [method, select] = useState<'cash' | 'transfer'>('transfer');
  const [difference, change] = useState('0');
  const [note, write] = useState('');
  const [confirmed, confirm] = useState(false);
  const { run, busy } = useAction();
  const { shift } = useCafe();
  const total = rows.wages + Number(difference);
  const open = rows.entries.some((a) => !a.clock_out);
  const disabled =
    open ||
    (method === 'cash' && !shift) ||
    !confirmed ||
    total <= 0 ||
    !Number.isSafeInteger(total) ||
    total > 1000000000;
  async function save() {
    if (disabled) return;
    const result = await run(
      teamApi.payout,
      {
        staff_id: rows.staff.id,
        range,
        attendance_ids: rows.entries.map((r) => r.id),
        wages: rows.wages,
        adjustment: Number(difference),
        method,
        note,
        confirmed,
      },
      'Đã ghi nhận lương và cập nhật sổ quỹ',
    );
    if (result) onClose();
  }
  return (
    <Modal
      title={'Ghi trả lương · ' + rows.staff.name}
      sub={fullDate(range.start) + ' – ' + fullDate(range.end)}
      onClose={onClose}
    >
      <Form submit={save}>
        <SummaryRow label={rows.entries.length + ' lượt chưa trả'}>{duration(rows.minutes)}</SummaryRow>
        <SummaryRow label="Tiền công theo giờ">{money(rows.wages)}</SummaryRow>
        {open && <Banner>Nhân viên còn lượt chưa chấm ra trong kỳ này.</Banner>}
        <Input
          label="Điều chỉnh (₫)"
          type="number"
          required
          step={1}
          min={-1000000000}
          max={1000000000}
          value={difference}
          onValue={(v) => {
            change(v);
            confirm(false);
          }}
          hint="Nhập số dương để cộng, số âm để trừ khoản đã đối chiếu."
        />
        <Area
          label="Ghi chú điều chỉnh"
          value={note}
          onValue={write}
          required={!!Number(difference)}
          minLength={Number(difference) ? 3 : 0}
          maxLength={500}
        />
        <Select
          label="Phương thức đã trả"
          value={method}
          onValue={(v) => {
            if (v !== 'cash' && v !== 'transfer') return;
            select(v);
            confirm(false);
          }}
        >
          <option value="transfer">Chuyển khoản</option>
          <option value="cash">Tiền mặt</option>
        </Select>
        {method === 'cash' && !shift && <Banner>Mở ca trước khi chi lương từ két.</Banner>}
        <SummaryRow strong label="Tổng thực chi">
          {money(total)}
        </SummaryRow>
        <Banner tone="blue">
          Ứng dụng ghi chi phí và khóa các lượt công này. Không gửi lệnh chuyển tiền. Tránh lập thêm
          phiếu chi cho cùng khoản lương.
        </Banner>
        <CheckBox checked={confirmed} onValue={confirm}>
          Đã đối chiếu bảng công và thực trả số tiền trên.
        </CheckBox>
        <FormActions onClose={onClose} disabled={disabled} busy={busy} label="Ghi trả vào sổ quỹ" />
      </Form>
    </Modal>
  );
}
