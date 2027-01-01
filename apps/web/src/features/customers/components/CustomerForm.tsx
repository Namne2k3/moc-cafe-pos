import { dateVN } from '#shared/domain';
import type { Customer } from '#shared/model';
import { customersApi } from '@/features/customers/api/customers.api';
import { useAction } from '@/shared/hooks/useAction';
import { Area, Input } from '@/shared/ui/Fields';
import { Form, FormActions } from '@/shared/ui/Form';
import { Modal } from '@/shared/ui/Modal';
import { type Close } from '@/shared/ui/types';
import { useState } from 'react';

export function CustomerForm({ customer: c, onClose }: { customer?: Customer } & Close) {
  const [form, set] = useState({
    name: c?.name || '',
    phone: c?.phone || '',
    note: c?.note || '',
    birthday: c?.birthday || '',
  });
  const { busy, run } = useAction();
  return (
    <Modal title={c ? 'Chỉnh sửa thành viên' : 'Thêm thành viên'} onClose={onClose}>
      <Form
        submit={async () => {
          if (
            await run(
              customersApi.save,
              { id: c?.id, ...form, birthday: form.birthday || null },
              'Đã lưu thành viên',
            )
          )
            onClose();
        }}
      >
        <Input
          label="Tên khách"
          maxLength={100}
          required
          autoFocus
          value={form.name}
          onValue={(name) => set({ ...form, name })}
        />
        <div className="grid2">
          <Input
            label="Số điện thoại"
            required
            type="tel"
            value={form.phone}
            onValue={(phone) => set({ ...form, phone })}
          />
          <Input
            label="Ngày sinh (tùy chọn)"
            type="date"
            max={dateVN()}
            value={form.birthday}
            onValue={(birthday) => set({ ...form, birthday })}
          />
        </div>
        <Area
          label="Ghi chú"
          value={form.note}
          maxLength={500}
          onValue={(note) => set({ ...form, note })}
        />
        <p className="sub">Chỉ nhập thông tin khách đã đồng ý cung cấp cho chương trình thành viên.</p>
        <FormActions label="Lưu thành viên" busy={busy} onClose={onClose} />
      </Form>
    </Modal>
  );
}
