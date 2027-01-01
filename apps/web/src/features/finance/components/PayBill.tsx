import { type Bill, type Method } from '#shared/model';
import { financeApi } from '@/features/finance/api/finance.api';
import { useAction } from '@/shared/hooks/useAction';
import { money } from '@/shared/lib/format';
import { Banner } from '@/shared/ui/Feedback';
import { Form, FormActions } from '@/shared/ui/Form';
import { SummaryRow } from '@/shared/ui/Layout';
import { Modal } from '@/shared/ui/Modal';
import { type Close } from '@/shared/ui/types';
import { useState } from 'react';
import { PaymentMethod } from './PaymentMethod';

export function PayBill({ bill: b, onClose }: { bill: Bill } & Close) {
  const { run, busy } = useAction();
  const [method, set] = useState<Method>('transfer');
  return (
    <Modal title="Xác nhận đã chi" size="sm" onClose={onClose}>
      <Form
        submit={async () => {
          if (await run(financeApi.payBill(b.id), { method }, 'Đã ghi nhận thanh toán')) onClose();
        }}
      >
        <SummaryRow label={b.label} strong>
          {money(b.amount)}
        </SummaryRow>
        <PaymentMethod value={method} set={set} />
        <Banner>Chỉ ghi vào sổ sau khi đã trả tiền thực tế.</Banner>
        <FormActions busy={busy} label="Ghi đã trả" onClose={onClose} />
      </Form>
    </Modal>
  );
}
