import { methods, type Method, type Order } from '#shared/model';
import { ordersApi } from '@/features/orders/api/orders.api';
import { useAction } from '@/shared/hooks/useAction';
import { money } from '@/shared/lib/format';
import { useCafe } from '@/shared/session/cafe-context';
import { Button } from '@/shared/ui/Button';
import { Banner } from '@/shared/ui/Feedback';
import { CheckBox, Input, NumberField, Select } from '@/shared/ui/Fields';
import { Form } from '@/shared/ui/Form';
import { SummaryRow } from '@/shared/ui/Layout';
import { Tabs } from '@/shared/ui/Navigation';
import { type Close } from '@/shared/ui/types';
import { Banknote, CheckCircle2, CreditCard, QrCode, Split } from 'lucide-react';
import { useState } from 'react';
import { cashSuggestions, preparePayment } from '../lib/payment';
import { BankQR } from './BankQR';
import { BuyerFields, emptyBuyer } from './BuyerFields';

export function PaymentPanel({
  orders,
  onPaid,
  onClose,
}: { orders: Order[]; onPaid: () => void } & Close) {
  const { shop, sepay, manage } = useCafe();
  const { run, busy } = useAction();
  const due = orders.reduce((a, o) => a + o.total, 0);
  const [pay, setPay] = useState<Method | 'split'>('cash');
  const [cash, setCash] = useState<number>(due);
  const [first, setFirst] = useState<number>(Math.floor(due / 2));
  const [second, setSecond] = useState<'card' | 'transfer'>('card');
  const [reason, setReason] = useState('');
  const [confirmed, confirm] = useState(false);
  const [buyer, setBuyer] = useState(orders[0].buyer || emptyBuyer);
  const [withBuyer, showBuyer] = useState(!!orders[0].buyer);
  const { auto, change, disabled, parts } = preparePayment({
    pay,
    due,
    cash,
    first,
    second,
    reason,
    confirmed,
    sepay,
    manage,
  });
  const savedBuyer = orders[0].buyer;
  const buyerDirty =
    orders.length === 1 &&
    (withBuyer !== !!savedBuyer ||
      (withBuyer &&
        !!savedBuyer &&
        (['type', 'name', 'address', 'tax_code', 'email'] as const).some(
          (k) => buyer[k] !== savedBuyer[k],
        )));
  const qr = pay === 'transfer' && orders.length === 1 && !!shop.bank_account;
  const denominations = cashSuggestions(due);
  async function submit() {
    if (disabled || busy) return;
    if (
      await run(
        ordersApi.pay,
        {
          ids: orders.map((o) => o.id),
          parts,
          buyer: orders.length === 1 && withBuyer ? buyer : null,
          note: reason,
        },
        'Đã ghi nhận ' + money(due),
      )
    )
      onPaid();
  }
  return (
    <Form submit={submit}>
      <div className="due-box">
        <div>
          <strong>
            {orders.length === 1
              ? 'Đơn #' + orders[0].number
              : orders.length + ' đơn · ' + orders[0].table_name}
          </strong>
          <div className="sub">Tổng cần thu</div>
        </div>
        <strong>{money(due)}</strong>
      </div>
      {due > 0 ? (
        <Tabs
          className="tender-tabs"
          value={pay}
          onChange={(v) => {
            setPay(v);
            confirm(false);
            setReason('');
          }}
          items={[
            [
              'cash',
              <>
                <Banknote size={18} />
                Tiền mặt
              </>,
            ],
            [
              'transfer',
              <>
                <QrCode size={18} />
                Chuyển khoản
              </>,
            ],
            [
              'card',
              <>
                <CreditCard size={18} />
                Thẻ
              </>,
            ],
            [
              'split',
              <>
                <Split size={18} />
                Chia
              </>,
            ],
          ]}
        />
      ) : (
        <Banner tone="green">Đơn đã được giảm toàn bộ. Xác nhận để kết sổ 0 ₫.</Banner>
      )}
      {pay === 'cash' && due > 0 && (
        <>
          <NumberField
            label="Tiền khách đưa (₫)"
            value={cash}
            min={due}
            max={1000000000}
            onValue={setCash}
            autoFocus
            onFocus={(e) => e.target.select()}
          />
          <div className="chip-row">
            {denominations.map((n) => (
              <Button
                key={n}
                size="sm"
                variant={cash === n ? 'tinted' : 'plain'}
                onClick={() => setCash(n)}
              >
                {n === due ? 'Vừa đủ' : money(n)}
              </Button>
            ))}
          </div>
          <SummaryRow label={change >= 0 ? 'Tiền trả lại' : 'Còn thiếu'} strong>
            <span className={change >= 0 ? 'green-text' : 'red-text'}>{money(Math.abs(change))}</span>
          </SummaryRow>
        </>
      )}
      {pay === 'split' && (
        <>
          <div className="grid2">
            <NumberField
              label="Tiền mặt nhận đủ (₫)"
              value={first}
              min={1}
              max={due - 1}
              onValue={setFirst}
            />
            <Select
              label="Phần còn lại"
              value={second}
              onValue={(v) => {
                setSecond(v as 'card' | 'transfer');
                confirm(false);
              }}
            >
              <option value="card">Thẻ</option>
              <option value="transfer">Chuyển khoản</option>
            </Select>
          </div>
          <SummaryRow label={methods[second]} strong>
            {money(due - first)}
          </SummaryRow>
        </>
      )}
      {qr && (!auto || !buyerDirty) && (
        <BankQR bank={shop} amount={due} reference={orders[0].reference} automatic={sepay} />
      )}
      {pay === 'transfer' && !qr && (
        <Banner>
          {orders.length > 1
            ? 'Mỗi đơn có mã chuyển khoản riêng. Mở từng đơn để nhận tiền tự động.'
            : 'Chưa cài tài khoản VietQR. Chỉ xác nhận sau khi nhận đủ tiền.'}
        </Banner>
      )}
      {auto && (
        <Banner tone="blue">
          {manage
            ? 'Hệ thống tự ghi nhận khi giao dịch khớp. Chỉ xác nhận thủ công khi đã kiểm tra sao kê.'
            : 'Chờ kết quả từ ngân hàng. Nếu lỗi, liên hệ quản lý.'}
        </Banner>
      )}
      {auto && manage && (
        <Input
          label="Lý do xác nhận thủ công"
          value={reason}
          onValue={setReason}
          required
          minLength={5}
        />
      )}
      {pay !== 'cash' && (!auto || manage) && (
        <CheckBox checked={confirmed} onValue={confirm}>
          Đã kiểm tra và nhận đủ {money(due)}.
        </CheckBox>
      )}
      {orders.length === 1 && (
        <>
          <CheckBox checked={withBuyer} onValue={showBuyer}>
            Thông tin người mua để xuất hóa đơn
          </CheckBox>
          {withBuyer && (
            <>
              <BuyerFields value={buyer} onChange={setBuyer} />
              {!shop.invoice_enabled && (
                <Banner>Chỉ lưu thông tin người mua. Chưa bật gửi yêu cầu hóa đơn.</Banner>
              )}
            </>
          )}
          {auto && buyerDirty && (
            <>
              <Banner>
                Hãy lưu thông tin người mua trước khi đưa mã QR cho khách. Đơn sẽ tự chốt khi nhận chuyển
                khoản.
              </Banner>
              <Button
                busy={busy}
                onClick={() =>
                  void run(
                    ordersApi.buyer(orders[0].id),
                    { buyer: withBuyer ? buyer : null },
                    'Đã lưu thông tin hóa đơn',
                  )
                }
              >
                Lưu trước khi chuyển khoản
              </Button>
            </>
          )}
        </>
      )}
      <div className="form-actions">
        <Button onClick={onClose}>Quay lại</Button>
        <Button variant="green" type="submit" busy={busy} disabled={disabled} icon={CheckCircle2}>
          Xác nhận thu
        </Button>
      </div>
    </Form>
  );
}
