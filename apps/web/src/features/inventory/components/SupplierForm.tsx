import { type Supplier } from '#shared/model';
import { inventoryApi } from '@/features/inventory/api/inventory.api';
import { useAction } from '@/shared/hooks/useAction';
import { Area, CheckBox, Input } from '@/shared/ui/Fields';
import { Form, FormActions } from '@/shared/ui/Form';
import { Modal } from '@/shared/ui/Modal';
import { type Close } from '@/shared/ui/types';
import { useState } from 'react';

export function SupplierForm({ supplier: s, onClose }: { supplier?: Supplier } & Close) {
  const [form, set] = useState(s || { name: '', phone: '', note: '', active: true });
  const { busy, run } = useAction();
  return (
    <Modal size="sm" title={s ? 'Sửa nhà cung cấp' : 'Thêm nhà cung cấp'} onClose={onClose}>
      <Form
        submit={async () => {
          if (await run(inventoryApi.supplier, form, 'Đã lưu nhà cung cấp')) onClose();
        }}
      >
        <Input
          label="Tên nhà cung cấp"
          required
          value={form.name}
          onValue={(name) => set({ ...form, name })}
          autoFocus
        />
        <Input
          label="Số điện thoại"
          type="tel"
          value={form.phone}
          onValue={(phone) => set({ ...form, phone })}
        />
        <Area
          label="Địa chỉ, thông tin giao hàng"
          value={form.note}
          onValue={(note) => set({ ...form, note })}
        />
        <CheckBox checked={form.active} onValue={(active) => set({ ...form, active })}>
          Đang hợp tác
        </CheckBox>
        <FormActions onClose={onClose} busy={busy} />
      </Form>
    </Modal>
  );
}
