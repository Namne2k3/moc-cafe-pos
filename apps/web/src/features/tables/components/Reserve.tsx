import { type Reservation, type Table } from '#shared/model';
import { tablesApi } from '@/features/tables/api/tables.api';
import { useAction } from '@/shared/hooks/useAction';
import { instant, localInput } from '@/shared/lib/format';
import { Area, Input, NumberField, Select } from '@/shared/ui/Fields';
import { Form, FormActions } from '@/shared/ui/Form';
import { Modal } from '@/shared/ui/Modal';
import { type Close } from '@/shared/ui/types';
import { useState } from 'react';

export function Reserve({
  tables,
  table,
  reservation: r,
  onClose,
}: { tables: Table[]; table?: Table; reservation?: Reservation } & Close) {
  const [form, set] = useState({
    table_id: r?.table_id || table?.id || '',
    name: r?.name || '',
    phone: r?.phone || '',
    guests: r?.guests || 2,
    starts_at: localInput(r?.starts_at || Date.now() + 3600000),
    ends_at: localInput(r?.ends_at || Date.now() + 9000000),
    note: r?.note || '',
  });
  const { run, busy } = useAction();
  const save = async () => {
    const a = { ...form, id: r?.id, starts_at: instant(form.starts_at), ends_at: instant(form.ends_at) };
    if (await run(tablesApi.reserve, a, 'Đã lưu lịch đặt bàn')) onClose();
  };
  return (
    <Modal title={r ? 'Đổi lịch đặt' : 'Đặt bàn'} onClose={onClose}>
      <Form submit={save}>
        <div className="grid2">
          <Input
            label="Tên khách"
            autoFocus
            value={form.name}
            onValue={(name) => set({ ...form, name })}
            required
          />
          <Input
            label="Số điện thoại"
            type="tel"
            value={form.phone}
            onValue={(phone) => set({ ...form, phone })}
            required
          />
        </div>
        <div className="grid2">
          <Select
            label="Bàn"
            required
            value={form.table_id}
            onValue={(table_id) => set({ ...form, table_id })}
          >
            <option value="">Chọn bàn</option>
            {tables
              .filter((t) => t.active)
              .map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name} · {t.seats} chỗ
                </option>
              ))}
          </Select>
          <NumberField
            label="Số khách"
            min={1}
            max={100}
            value={form.guests}
            onValue={(guests) => set({ ...form, guests })}
          />
        </div>
        <Input
          label="Giờ đến"
          required
          type="datetime-local"
          value={form.starts_at}
          onValue={(starts_at) =>
            set({
              ...form,
              starts_at,
              ends_at: starts_at ? localInput(Date.parse(starts_at + '+07:00') + 5400000) : '',
            })
          }
        />
        <Input
          label="Dự kiến kết thúc"
          required
          type="datetime-local"
          value={form.ends_at}
          onValue={(ends_at) => set({ ...form, ends_at })}
        />
        <Area label="Ghi chú" value={form.note} onValue={(note) => set({ ...form, note })} />
        <FormActions label="Lưu lịch đặt" onClose={onClose} busy={busy} />
      </Form>
    </Modal>
  );
}
