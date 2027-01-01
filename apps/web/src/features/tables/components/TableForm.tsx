import { type Table } from '#shared/model';
import { tablesApi } from '@/features/tables/api/tables.api';
import { useAction } from '@/shared/hooks/useAction';
import { CheckBox, Input, NumberField } from '@/shared/ui/Fields';
import { Form, FormActions } from '@/shared/ui/Form';
import { Modal } from '@/shared/ui/Modal';
import { type Close } from '@/shared/ui/types';
import { useState } from 'react';

export function TableForm({ table, onClose }: { table?: Table } & Close) {
  const [t, set] = useState(table || { name: '', area: 'Trong nhà', seats: 4, active: true });
  const { run, busy } = useAction();
  return (
    <Modal title={table ? 'Sửa bàn' : 'Thêm bàn'} size="sm" onClose={onClose}>
      <Form
        submit={async () => {
          if (await run(tablesApi.save, t, 'Đã lưu bàn')) onClose();
        }}
      >
        <Input
          required
          maxLength={100}
          label="Tên bàn"
          autoFocus
          value={t.name}
          onValue={(name) => set({ ...t, name })}
        />
        <div className="grid2">
          <Input required label="Khu vực" value={t.area} onValue={(area) => set({ ...t, area })} />
          <NumberField
            label="Số chỗ"
            min={1}
            max={100}
            value={t.seats}
            onValue={(seats) => set({ ...t, seats })}
          />
        </div>
        <CheckBox checked={t.active} onValue={(active) => set({ ...t, active })}>
          Đang sử dụng
        </CheckBox>
        <FormActions onClose={onClose} busy={busy} />
      </Form>
    </Modal>
  );
}
