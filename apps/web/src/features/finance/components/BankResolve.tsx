import { type BankEvent } from '#shared/model';
import { financeApi } from '@/features/finance/api/finance.api';
import { useUnpaidOrders } from '@/features/orders/hooks/useOrdersQueries';
import { useAction } from '@/shared/hooks/useAction';
import { money } from '@/shared/lib/format';
import { Banner } from '@/shared/ui/Feedback';
import { Area, Select } from '@/shared/ui/Fields';
import { Form, FormActions } from '@/shared/ui/Form';
import { SummaryRow } from '@/shared/ui/Layout';
import { Modal } from '@/shared/ui/Modal';
import { type Close } from '@/shared/ui/types';
import { useState } from 'react';

export function BankResolve({ event: e, onClose }: { event: BankEvent } & Close) {
  const [id, select] = useState('');
  const [note, write] = useState('');
  const { data } = useUnpaidOrders();
  const { run, busy } = useAction();
  return (
    <Modal title={'Đối soát giao dịch ' + e.external_id} onClose={onClose}>
      <Form
        submit={async () => {
          if (
            await run(
              financeApi.resolve(e.external_id),
              { order_id: id || undefined, note },
              'Đã xử lý giao dịch',
            )
          )
            onClose();
        }}
      >
        <SummaryRow label={e.reference || 'Thiếu mã đơn'} strong>
          {money(e.amount)}
        </SummaryRow>
        <Banner>{e.note}</Banner>
        <Select label="Kết quả đối soát" value={id} onValue={select}>
          <option value="">Đã xử lý ngoài hệ thống, không thu đơn</option>
          {e.note !== 'Khác tài khoản nhận' &&
            data?.orders
              .filter((o) => o.total === e.amount)
              .map((o) => (
                <option key={o.id} value={o.id}>
                  Thu đơn #{o.number} · {o.table_name || o.guest || o.reference}
                </option>
              ))}
        </Select>
        <Area
          label="Lý do và bằng chứng đối chiếu"
          required
          minLength={5}
          maxLength={240}
          value={note}
          onValue={write}
        />
        <FormActions
          onClose={onClose}
          busy={busy}
          label={id ? 'Xác nhận thu đơn' : 'Đánh dấu đã xử lý'}
        />
      </Form>
    </Modal>
  );
}
