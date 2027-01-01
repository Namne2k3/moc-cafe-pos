import { type Ingredient, type Supplier } from '#shared/model';
import { inventoryApi } from '@/features/inventory/api/inventory.api';
import { useAction } from '@/shared/hooks/useAction';
import { Banner } from '@/shared/ui/Feedback';
import { CheckBox, Input, NumberField, Select } from '@/shared/ui/Fields';
import { Form, FormActions } from '@/shared/ui/Form';
import { Modal } from '@/shared/ui/Modal';
import { type Close } from '@/shared/ui/types';
import { useState } from 'react';

export function IngredientForm({
  item: i,
  suppliers,
  onClose,
}: { item?: Ingredient; suppliers: Supplier[] } & Close) {
  const [form, set] = useState(
    i
      ? {
          name: i.name,
          unit: i.unit,
          minimum: i.minimum,
          target: i.target,
          supplier_id: i.supplier_id,
          active: i.active,
        }
      : { name: '', unit: 'g', minimum: 0, target: 0, supplier_id: null as string | null, active: true },
  );
  const { busy, run } = useAction();
  return (
    <Modal title={i ? 'Sửa nguyên liệu' : 'Thêm nguyên liệu'} onClose={onClose}>
      <Form
        submit={async () => {
          if (await run(inventoryApi.ingredient, { ...form, id: i?.id }, 'Đã lưu nguyên liệu'))
            onClose();
        }}
      >
        <Input
          label="Tên nguyên liệu"
          value={form.name}
          onValue={(name) => set({ ...form, name })}
          required
          autoFocus
        />
        <div className="grid2">
          <Input
            label="Đơn vị cơ sở"
            value={form.unit}
            required
            list="units"
            onValue={(unit) => set({ ...form, unit })}
          />
          <datalist id="units">
            {['g', 'ml', 'cái', 'miếng', 'chai', 'gói', 'viên', 'quả'].map((v) => (
              <option key={v}>{v}</option>
            ))}
          </datalist>
          <Select
            label="Nhà cung cấp"
            value={form.supplier_id || ''}
            onValue={(v) => set({ ...form, supplier_id: v || null })}
          >
            <option value="">Chưa chọn</option>
            {suppliers
              .filter((s) => s.active || s.id === form.supplier_id)
              .map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
          </Select>
        </div>
        <div className="grid2">
          <NumberField
            label={'Cảnh báo khi còn (' + form.unit + ')'}
            decimal
            value={form.minimum}
            onValue={(minimum) => set({ ...form, minimum })}
          />
          <NumberField
            label={'Tồn mục tiêu (' + form.unit + ')'}
            decimal
            value={form.target}
            min={form.minimum}
            onValue={(target) => set({ ...form, target })}
          />
        </div>
        <Banner tone="blue">
          Dùng cùng đơn vị khi nhập hàng và pha chế. Ví dụ, 1 kg cà phê nhập thành 1.000 g.
        </Banner>
        <CheckBox checked={form.active} onValue={(active) => set({ ...form, active })}>
          Đang sử dụng
        </CheckBox>
        <FormActions busy={busy} onClose={onClose} label="Lưu nguyên liệu" />
      </Form>
    </Modal>
  );
}
