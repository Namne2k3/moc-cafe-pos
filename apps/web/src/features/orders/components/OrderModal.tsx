import { isActive } from '#shared/model';
import { nextOrderState } from '#shared/order-state';
import { useCatalog } from '@/features/catalog/hooks/useCatalogQueries';
import { ordersApi, receiptUrl } from '@/features/orders/api/orders.api';
import { useOrder } from '@/features/orders/hooks/useOrdersQueries';
import { useAction } from '@/shared/hooks/useAction';
import { printPage } from '@/shared/lib/files';
import { money, nameOf, stamp } from '@/shared/lib/format';
import { useCafe } from '@/shared/session/cafe-context';
import { Button, IconButton } from '@/shared/ui/Button';
import { Banner, Loading } from '@/shared/ui/Feedback';
import { Area, CheckBox, Select } from '@/shared/ui/Fields';
import { Form, FormActions } from '@/shared/ui/Form';
import { SummaryRow } from '@/shared/ui/Layout';
import { Modal } from '@/shared/ui/Modal';
import { PrintArea } from '@/shared/ui/PrintArea';
import { Paid, State } from '@/shared/ui/Status';
import { type Close } from '@/shared/ui/types';
import { ArrowRightLeft, Check, Download, Printer, Wallet, XCircle } from 'lucide-react';
import { useEffect, useState } from 'react';
import { nextText } from '../lib/kitchen-states';
import { OrderTotals } from './OrderTotals';
import { PaymentPanel } from './PaymentPanel';
import { Receipt } from './Receipt';
import { TicketLines } from './TicketLines';

export function OrderModal({
  orderId,
  onClose,
  pay = false,
}: { orderId: string; pay?: boolean } & Close) {
  const { data: o, error } = useOrder(orderId);
  const c = useCafe();
  const { run, busy } = useAction();
  const [mode, setMode] = useState<'detail' | 'pay' | 'cancel' | 'move'>(pay ? 'pay' : 'detail');
  const [reason, setReason] = useState(''),
    [returned, setReturned] = useState(false),
    [table, setTable] = useState('');
  const [kitchen, printKitchen] = useState(false);
  const { data: catalog } = useCatalog(mode === 'move');
  const back = () => setMode('detail');
  useEffect(() => {
    if (o?.payment !== 'unpaid' && o?.payment && mode === 'pay') back();
  }, [o?.payment, mode]);
  if (!o)
    return (
      <Modal title="Chi tiết đơn" onClose={onClose}>
        <Loading error={error} short />
      </Modal>
    );
  const refund = o.payment === 'paid',
    active = isActive(o);
  const canCancel =
    o.state !== 'cancelled' &&
    (c.manage || (!refund && c.sales && (o.state === 'pending' || (o.state === 'queued' && c.till))));
  const next = nextOrderState[o.state];
  const canMove = active && c.sales;
  const canAdvance =
    !!next && (o.state === 'pending' ? c.sales : o.state === 'ready' || c.user.role !== 'server');
  const doPrint = (k: boolean) => {
    printKitchen(k);
    setTimeout(printPage, 60);
  };
  async function advance() {
    if (!next || !canAdvance) return;
    const r = await run(ordersApi.advance(orderId), { state: next }, 'Đã cập nhật đơn hàng');
    if (r && next === 'served') onClose();
  }
  return (
    <Modal
      title={
        mode === 'pay'
          ? 'Thanh toán'
          : mode === 'cancel'
            ? refund
              ? 'Xác nhận hoàn tiền'
              : 'Hủy đơn hàng'
            : mode === 'move'
              ? 'Chuyển bàn'
              : 'Đơn #' + o.number
      }
      sub={nameOf(o) + ' · ' + stamp(o.created_at) + ' · ' + o.creator}
      onClose={onClose}
    >
      {mode === 'pay' && o.payment === 'unpaid' ? (
        <PaymentPanel orders={[o]} onPaid={back} onClose={back} />
      ) : mode === 'cancel' ? (
        <Form
          submit={async () => {
            if (
              await run(
                ordersApi.cancel(o.id),
                { reason, refund },
                refund ? 'Đã ghi hoàn tiền' : 'Đã hủy đơn',
              )
            )
              onClose();
          }}
        >
          <Banner tone="amber">
            Đơn #{o.number} · {money(o.total)}.{' '}
            {o.state === 'pending'
              ? 'Đơn chưa xuất nguyên liệu.'
              : o.state === 'queued'
                ? 'Nguyên liệu sẽ được trả về đúng lô.'
                : 'Đã bắt đầu pha nên lượng tiêu hao sẽ được giữ lại.'}
          </Banner>
          <Area
            label="Lý do"
            placeholder="Ghi lý do để đối soát"
            value={reason}
            required
            minLength={3}
            maxLength={250}
            onValue={setReason}
          />
          {refund && (
            <CheckBox checked={returned} onValue={setReturned}>
              Đã hoàn tiền thực tế cho khách theo các phương thức ban đầu. Thao tác này chỉ ghi sổ.
            </CheckBox>
          )}
          <FormActions
            busy={busy}
            onClose={back}
            danger
            label={refund ? 'Ghi hoàn tiền' : 'Xác nhận hủy'}
            disabled={refund && !returned}
          />
        </Form>
      ) : mode === 'move' ? (
        <Form
          submit={async () => {
            if (await run(ordersApi.move(o.id), { table_id: table }, 'Đã chuyển bàn')) back();
          }}
        >
          <Select label="Chọn bàn mới" required value={table} onValue={setTable}>
            <option value="">Chọn bàn</option>
            {catalog?.tables
              .filter((t) => t.active && t.id !== o.table_id)
              .map((t) => (
                <option key={t.id} value={t.id}>
                  {t.area} · {t.name}
                </option>
              ))}
          </Select>
          <FormActions onClose={back} busy={busy} label="Chuyển bàn" />
        </Form>
      ) : (
        <div className="stack">
          <div className="row-flex">
            <div className="chip-row">
              <State value={o.state} />
              {o.state !== 'cancelled' || o.payment === 'refunded' ? <Paid value={o.payment} /> : null}
            </div>
            {c.till && (
              <div className="actions">
                <a
                  href={receiptUrl(o.id)}
                  download
                  className="text-link"
                  aria-label="Tải phiếu PDF"
                  title="Tải phiếu PDF"
                >
                  <Download size={18} />
                </a>
                <IconButton
                  label="In phiếu bán hàng"
                  icon={Printer}
                  variant="plain"
                  onClick={() => doPrint(false)}
                />
              </div>
            )}
          </div>
          {(o.guest || o.customer_name) && (
            <SummaryRow label="Khách hàng">{o.customer_name || o.guest}</SummaryRow>
          )}
          {o.note && <Banner>{o.note}</Banner>}
          <TicketLines order={o} />
          <OrderTotals o={o} />
          {o.reason && (
            <Banner tone="red">
              {o.reason}
              {o.stock_returned ? ' · Đã hoàn kho' : ''}
            </Banner>
          )}
          {o.buyer && (
            <div className="sub">
              Người mua · {o.buyer.name} {o.buyer.tax_code}
            </div>
          )}
          {c.till && <div className="sub">Mã chuyển khoản · {o.reference}</div>}
          <div className="chip-row">
            {active && o.state !== 'pending' && (
              <Button size="sm" icon={Printer} onClick={() => doPrint(true)}>
                In pha chế
              </Button>
            )}
            {canMove && (
              <Button size="sm" icon={ArrowRightLeft} onClick={() => setMode('move')}>
                Chuyển bàn
              </Button>
            )}
            {canCancel && (
              <Button size="sm" variant="danger-soft" icon={XCircle} onClick={() => setMode('cancel')}>
                {refund ? 'Hoàn tiền' : 'Hủy đơn'}
              </Button>
            )}
          </div>
          {active && (
            <div className="order-actions">
              {canAdvance && (
                <Button
                  busy={busy}
                  variant={
                    c.till && o.payment === 'unpaid' && o.state !== 'pending' ? 'tinted' : 'green'
                  }
                  icon={Check}
                  onClick={advance}
                >
                  {nextText[o.state]}
                </Button>
              )}
              {c.till && o.payment === 'unpaid' && o.state !== 'pending' && (
                <Button variant="green" icon={Wallet} onClick={() => setMode('pay')}>
                  Thanh toán
                </Button>
              )}
            </div>
          )}
        </div>
      )}
      <PrintArea>
        <Receipt o={o} shop={c.shop} kitchen={kitchen} />
      </PrintArea>
    </Modal>
  );
}
