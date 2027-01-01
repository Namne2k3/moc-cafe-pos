import { periods, type Routine } from '#shared/model';
import { shiftsApi } from '@/features/shifts/api/shifts.api';
import { useAction } from '@/shared/hooks/useAction';
import { CheckBox, Input, Select } from '@/shared/ui/Fields';
import { Form, FormActions } from '@/shared/ui/Form';
import { Modal } from '@/shared/ui/Modal';
import { type Close } from '@/shared/ui/types';
import { useState } from 'react';

export function RoutineEdit({ row, onClose }: { row?: Routine } & Close) {
  const { run, busy } = useAction();
  const [name, setName] = useState(row?.name || ''),
    [active, isActive] = useState(row?.active ?? true),
    [period, setPeriod] = useState(row?.period || 'open');
  return (
    <Modal title={row ? 'Sửa công việc' : 'Thêm việc mỗi ca'} onClose={onClose} size="sm">
      <Form
        submit={async () => {
          if (await run(shiftsApi.routine, { id: row?.id, name, active, period }, 'Đã lưu công việc'))
            onClose();
        }}
      >
        <Input value={name} onValue={setName} label="Công việc" maxLength={100} required autoFocus />
        <Select label="Thời điểm" value={period} onValue={(v) => setPeriod(v as Routine['period'])}>
          {Object.entries(periods).map(([k, v]) => (
            <option key={k} value={k}>
              {v}
            </option>
          ))}
        </Select>
        <CheckBox checked={active} onValue={isActive}>
          Hiển thị trong ca
        </CheckBox>
        <FormActions onClose={onClose} busy={busy} />
      </Form>
    </Modal>
  );
}
