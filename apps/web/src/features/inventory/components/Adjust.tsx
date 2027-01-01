import { dateVN, roundQty } from '#shared/domain';
import { type Ingredient, type Lot } from '#shared/model';
import { inventoryApi } from '@/features/inventory/api/inventory.api';
import { useAction } from '@/shared/hooks/useAction';
import { fullDate, num } from '@/shared/lib/format';
import { Banner } from '@/shared/ui/Feedback';
import { Area, Input, NumberField } from '@/shared/ui/Fields';
import { Form, FormActions } from '@/shared/ui/Form';
import { SummaryRow } from '@/shared/ui/Layout';
import { Modal } from '@/shared/ui/Modal';
import { Tabs } from '@/shared/ui/Navigation';
import { type Close } from '@/shared/ui/types';
import { useState } from 'react';

export function Adjust({ item, lot, onClose }: { item: Ingredient; lot?: Lot } & Close) {
  const [kind, set] = useState<'count' | 'waste'>(lot ? 'waste' : 'count');
  const [qty, change] = useState(lot?.qty ?? item.qty);
  const [cost, setCost] = useState(0);
  const [expires, expiry] = useState('');
  const [note, setNote] = useState(lot?.expires_on && lot.expires_on < dateVN() ? 'Lô quá hạn' : '');
  const { busy, run } = useAction();
  const delta = kind === 'count' ? roundQty(qty - item.qty) : -qty;
  return (
    <Modal
      title={item.name}
      sub={'Tồn thực tế trên sổ · ' + num(item.qty) + ' ' + item.unit}
      size="sm"
      onClose={onClose}
    >
      <Form
        submit={async () => {
          const body = {
            ingredient_id: item.id,
            kind,
            quantity: qty,
            note,
            expected: item.qty,
            lot_id: lot?.id,
            cost: delta > 0 ? cost : undefined,
            expires_on: expires || null,
          };
          if (await run(inventoryApi.adjust, body, 'Đã ghi sổ kho')) onClose();
        }}
      >
        {!lot && (
          <Tabs
            value={kind}
            onChange={(v) => {
              set(v);
              change(v === 'count' ? item.qty : 0);
            }}
            items={[
              ['count', 'Kiểm kê'],
              ['waste', 'Ghi hao hụt'],
            ]}
          />
        )}
        {lot && (
          <Banner>
            Xuất đúng lô nhập {fullDate(lot.received_at)} · {num(lot.qty)} {item.unit}.
          </Banner>
        )}
        <NumberField
          label={(kind === 'count' ? 'Số lượng đếm được' : 'Số lượng hao hụt') + ' (' + item.unit + ')'}
          decimal
          min={kind === 'waste' ? 0.001 : 0}
          max={kind === 'waste' ? (lot?.qty ?? item.qty) : 10000000}
          value={qty}
          onValue={(v) => {
            change(v);
            setCost(Math.round(Math.max(v - item.qty, 0) * item.unit_cost));
          }}
        />
        {delta > 0 && (
          <>
            <NumberField label="Tổng giá vốn phần tăng (₫)" value={cost} onValue={setCost} />
            <Input
              label="Hạn dùng (nếu có)"
              type="date"
              min={dateVN()}
              value={expires}
              onValue={expiry}
            />
          </>
        )}
        <Area
          label="Lý do điều chỉnh"
          required
          minLength={2}
          maxLength={250}
          value={note}
          onValue={setNote}
        />
        <SummaryRow label="Biến động kho" strong>
          {delta > 0 ? '+' : ''}
          {num(delta)} {item.unit}
        </SummaryRow>
        <FormActions
          busy={busy}
          label={delta ? 'Ghi điều chỉnh' : 'Xác nhận khớp sổ'}
          onClose={onClose}
          disabled={!delta && kind === 'waste'}
        />
      </Form>
    </Modal>
  );
}
