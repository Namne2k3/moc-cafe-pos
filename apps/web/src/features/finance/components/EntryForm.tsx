import { entryKinds, type Method } from '#shared/model';
import { financeApi } from '@/features/finance/api/finance.api';
import { useAction } from '@/shared/hooks/useAction';
import { money } from '@/shared/lib/format';
import { useCafe } from '@/shared/session/cafe-context';
import { Banner } from '@/shared/ui/Feedback';
import { Area, Input, Select } from '@/shared/ui/Fields';
import { Form, FormActions } from '@/shared/ui/Form';
import { Modal } from '@/shared/ui/Modal';
import { type Close } from '@/shared/ui/types';
import { useState } from 'react';
import { Category } from './Category';
import { PaymentMethod } from './PaymentMethod';

export function EntryForm({ onClose }: Close) {
  const { manage } = useCafe();
  const [kind, choose] = useState<Exclude<keyof typeof entryKinds, 'purchase'>>('expense');
  const [method, setMethod] = useState<Method>('cash');
  const [amount, set] = useState(''),
    [category, pick] = useState(''),
    [note, write] = useState('');
  const { run, busy } = useAction();
  const internal = ['deposit', 'withdraw'].includes(kind);
  return (
    <Modal title="Lập phiếu thu chi" onClose={onClose}>
      <Form
        submit={async () => {
          if (
            await run(
              financeApi.record,
              { kind, category, method, amount: +amount, note },
              'Đã ghi vào sổ quỹ',
            )
          )
            onClose();
        }}
      >
        <div className="grid2">
          <Select
            label="Loại giao dịch"
            value={kind}
            onValue={(v) => {
              if (v !== 'expense' && v !== 'income' && v !== 'deposit' && v !== 'withdraw') return;
              choose(v);
              if (['deposit', 'withdraw'].includes(v)) setMethod('cash');
            }}
          >
            {Object.entries(entryKinds)
              .filter(([k]) => k !== 'purchase' && (manage || k !== 'withdraw'))
              .map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
          </Select>
          <PaymentMethod value={method} set={setMethod} disabled={!manage || internal} />
          <Category value={category} set={pick} />
          <Input
            label="Số tiền (₫)"
            type="number"
            inputMode="numeric"
            min="1"
            max="1000000000"
            value={amount}
            required
            onValue={set}
            hint={amount ? money(+amount) : ''}
          />
        </div>
        <Area label="Nội dung, chứng từ" value={note} onValue={write} required maxLength={300} />
        <Banner tone="blue">
          {internal
            ? 'Nộp và rút quỹ chỉ thay đổi số tiền trong két.'
            : 'Chi mua nguyên liệu cần thực hiện từ phiếu nhập kho để không tính trùng chi phí.'}
        </Banner>
        <FormActions busy={busy} label="Ghi sổ" onClose={onClose} />
      </Form>
    </Modal>
  );
}
