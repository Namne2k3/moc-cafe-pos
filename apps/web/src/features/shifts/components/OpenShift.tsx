import { shiftsApi } from '@/features/shifts/api/shifts.api';
import { useAction } from '@/shared/hooks/useAction';
import { money } from '@/shared/lib/format';
import { Button } from '@/shared/ui/Button';
import { Input } from '@/shared/ui/Fields';
import { Form } from '@/shared/ui/Form';
import { Modal } from '@/shared/ui/Modal';
import { type Close } from '@/shared/ui/types';
import { useState } from 'react';

export function OpenShift({ onClose }: Close) {
  const { busy, run } = useAction();
  const [amount, setAmount] = useState('500000');
  return (
    <Modal size="sm" title="Mở ca bán hàng" onClose={onClose}>
      <Form
        submit={async () => {
          if (await run(shiftsApi.open, { opening_cash: +amount }, 'Đã mở ca bán hàng')) onClose();
        }}
      >
        <Input
          label="Tiền mặt đầu ca (₫)"
          required
          type="number"
          inputMode="numeric"
          autoFocus
          min={0}
          max={1000000000}
          value={amount}
          onValue={setAmount}
          hint={money(+amount)}
        />
        <div className="chip-row">
          {[0, 200000, 500000, 1000000].map((n) => (
            <Button
              key={n}
              size="sm"
              variant={+amount === n ? 'tinted' : 'plain'}
              onClick={() => setAmount(String(n))}
            >
              {money(n)}
            </Button>
          ))}
        </div>
        <Button type="submit" variant="green" busy={busy}>
          Mở ca
        </Button>
      </Form>
    </Modal>
  );
}
