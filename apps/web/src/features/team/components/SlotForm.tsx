import { dateVN } from '#shared/domain';
import { roles, type Attendance, type Schedule, type Team as TeamData } from '#shared/model';
import { teamApi } from '@/features/team/api/team.api';
import { useAction } from '@/shared/hooks/useAction';
import { instant, localInput } from '@/shared/lib/format';
import { Area, Input, Select } from '@/shared/ui/Fields';
import { Form, FormActions } from '@/shared/ui/Form';
import { Modal } from '@/shared/ui/Modal';
import { type Close } from '@/shared/ui/types';
import { useState } from 'react';

export function SlotForm({
  data,
  schedule: s,
  attendance: a,
  correction = false,
  onClose,
}: { data: TeamData; schedule?: Schedule; attendance?: Attendance; correction?: boolean } & Close) {
  const [who, pick] = useState(s?.staff_id || a?.staff_id || '');
  const [begin, setBegin] = useState(
    s
      ? localInput(s.starts_at)
      : a
        ? localInput(a.clock_in)
        : correction
          ? localInput(Date.now() - 8 * 3600000)
          : dateVN() + 'T07:00',
  );
  const [end, setEnd] = useState(
    s
      ? localInput(s.ends_at)
      : a?.clock_out
        ? localInput(a.clock_out)
        : correction
          ? localInput()
          : dateVN() + 'T15:00',
  );
  const [note, write] = useState(s?.note || '');
  const { run, busy } = useAction();
  async function save() {
    const common = { staff_id: who, note };
    const result = correction
      ? await run(
          teamApi.attendance,
          { ...common, id: a?.id, clock_in: instant(begin), clock_out: instant(end) },
          'Đã cập nhật bảng công',
        )
      : await run(
          teamApi.schedule,
          { ...common, id: s?.id, starts_at: instant(begin), ends_at: instant(end) },
          'Đã lưu lịch làm việc',
        );
    if (result) onClose();
  }
  return (
    <Modal
      onClose={onClose}
      title={correction ? 'Điều chỉnh chấm công' : s ? 'Đổi lịch làm' : 'Xếp lịch làm'}
    >
      <Form submit={save}>
        <Select required label="Nhân viên" value={who} onValue={pick} disabled={!!a}>
          <option value="">Chọn nhân viên</option>
          {data.staff
            .filter((p) => p.active || p.id === who)
            .map((p) => (
              <option key={p.id} value={p.id}>
                {p.name} · {roles[p.role]}
              </option>
            ))}
        </Select>
        <Input
          required
          type="datetime-local"
          label="Bắt đầu"
          value={begin}
          onValue={(v) => {
            setBegin(v);
            if (!correction && v) setEnd(localInput(Date.parse(instant(v)) + 8 * 3600000));
          }}
        />
        <Input
          required
          type="datetime-local"
          label="Kết thúc"
          value={end}
          min={begin}
          onValue={setEnd}
        />
        <Area
          label={correction ? 'Lý do điều chỉnh' : 'Ghi chú'}
          required={correction}
          minLength={correction ? 3 : 0}
          value={note}
          onValue={write}
        />
        <FormActions busy={busy} onClose={onClose} label="Lưu" />
      </Form>
    </Modal>
  );
}
