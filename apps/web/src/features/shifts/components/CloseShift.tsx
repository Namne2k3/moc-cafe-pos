import { type Shift } from '#shared/model';
import { shiftsApi } from '@/features/shifts/api/shifts.api';
import { useAction } from '@/shared/hooks/useAction';
import { money } from '@/shared/lib/format';
import { notify } from '@/shared/lib/notify';
import { useCafe } from '@/shared/session/cafe-context';
import { Banner } from '@/shared/ui/Feedback';
import { Area, Input } from '@/shared/ui/Fields';
import { Form, FormActions } from '@/shared/ui/Form';
import { Modal } from '@/shared/ui/Modal';
import { type Close } from '@/shared/ui/types';
import { ArrowRight } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ShiftSummary } from './ShiftSummary';

export function CloseShift({ s, onClose }: { s: Shift } & Close) {
  const [count, setCount] = useState(''),
    [note, setNote] = useState('');
  const { run, busy } = useAction();
  const difference = Number(count) - s.expected_cash;
  const { tasks } = useCafe();
  return (
    <Modal title="Chốt ca bán hàng" size="sm" onClose={onClose}>
      <Form
        submit={async () => {
          const result = await run(shiftsApi.close, {
            shift_id: s.id,
            counted_cash: +count,
            note,
          });
          if (result) {
            notify(
              'Đã chốt ca bán hàng' +
                (result.drafts ? ' · Đã tạo ' + result.drafts + ' phiếu mua nháp' : ''),
            );
            onClose();
          }
        }}
      >
        {s.open_orders > 0 ? (
          <Banner>
            Còn {s.open_orders} đơn chưa hoàn tất.{' '}
            <Link className="text-link" to="/don-hang?status=active">
              Xử lý đơn <ArrowRight size={15} />
            </Link>
          </Banner>
        ) : tasks > 0 ? (
          <Banner>Còn {tasks} việc trong ca chưa đánh dấu xong.</Banner>
        ) : null}
        <ShiftSummary s={s} />
        <Input
          type="number"
          inputMode="numeric"
          min={0}
          max={1000000000}
          label="Tiền mặt đếm thực tế (₫)"
          required
          value={count}
          onValue={setCount}
        />
        {!!count && (
          <Banner tone={difference ? 'amber' : 'green'}>
            {difference ? 'Chênh lệch ' + money(difference) : 'Đã khớp két tiền.'}
          </Banner>
        )}
        <Area
          value={note}
          onValue={setNote}
          label={difference ? 'Giải trình chênh lệch' : 'Ghi chú bàn giao'}
          required={!!difference}
          minLength={difference ? 3 : 0}
        />
        <FormActions
          busy={busy}
          onClose={onClose}
          label="Xác nhận chốt ca"
          disabled={!!s.open_orders || !count}
        />
      </Form>
    </Modal>
  );
}
