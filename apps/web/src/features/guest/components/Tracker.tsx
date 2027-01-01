import { optionName } from '#shared/domain';
import { paymentLabels, serviceKinds, states, type ServiceKind } from '#shared/model';
import { guestApi } from '@/features/guest/api/guest.api';
import { useGuestTicket } from '@/features/guest/hooks/useGuestQueries';
import { BankQR } from '@/features/orders/components/BankQR';
import { useAction } from '@/shared/hooks/useAction';
import { money, time } from '@/shared/lib/format';
import { Button } from '@/shared/ui/Button';
import { Banner, Loading } from '@/shared/ui/Feedback';
import { Panel, SummaryRow } from '@/shared/ui/Layout';
import { Logo } from '@/shared/ui/Logo';
import { Photo } from '@/shared/ui/Photo';
import { Chip } from '@/shared/ui/Status';
import { ArrowLeft, BellRing, Check, ReceiptText } from 'lucide-react';
import { Link } from 'react-router-dom';

export function Tracker({ tracking }: { tracking: string }) {
  const { data: o, error, refetch } = useGuestTicket(tracking);
  const { run, busy } = useAction();
  async function ring(kind: ServiceKind) {
    await run(guestApi.request(tracking), { kind }, 'Đã báo cho nhân viên tại quán.');
    await refetch();
  }
  const table = sessionStorage.getItem('table:' + tracking);
  if (!o) return <Loading error={error} />;
  const steps = ['pending', 'queued', 'making', 'ready', 'served'] as const;
  return (
    <main className="guest-tracker stack">
      <Logo />
      <Panel>
        <div className="stack">
          <header className="row-flex">
            <div>
              <h2>{o.shop}</h2>
              <div className="sub">
                {o.table_name} · Đơn #{o.number} · {time(o.created_at)}
              </div>
            </div>
            <Chip tone={o.payment === 'paid' ? 'green' : 'amber'}>{paymentLabels[o.payment]}</Chip>
          </header>
          {o.state === 'cancelled' ? (
            <Banner tone="red">Đơn đã hủy. Vui lòng liên hệ quán nếu cần hỗ trợ.</Banner>
          ) : (
            <div className="ticket-progress">
              <h1>{states[o.state]}</h1>
              <div>
                {steps.map((step, i) => (
                  <i className={steps.indexOf(o.state as typeof step) >= i ? 'filled' : ''} key={step} />
                ))}
              </div>
              <span>
                {o.state === 'pending'
                  ? 'Nhân viên sẽ sớm xác nhận đơn.'
                  : o.state === 'served'
                    ? 'Chúc bạn ngon miệng!'
                    : 'Quán đang chuẩn bị món cho bạn.'}
              </span>
            </div>
          )}
          {o.items.map((l, i) => (
            <div key={i} className="inline-center">
              <Photo src={l.photo} />
              <div className="grow">
                <div className="row-flex">
                  <span>
                    {l.qty} × {l.name} {optionName(l)}
                  </span>
                  <strong>{money(l.price * l.qty)}</strong>
                </div>
                {l.note && <div className="sub">{l.note}</div>}
              </div>
            </div>
          ))}
          {o.note && <div className="sub">{o.note}</div>}
          <SummaryRow label="Tổng cộng" strong>
            {money(o.total)}
          </SummaryRow>
          {o.bank ? (
            <BankQR bank={o.bank} amount={o.total} reference={o.reference} automatic={o.auto_payment} />
          ) : (
            o.payment === 'unpaid' &&
            o.state !== 'cancelled' && (
              <Banner tone="blue">Thanh toán tại quầy với mã đơn #{o.number}.</Banner>
            )
          )}
          {o.can_request && (
            <div className="actions service-actions" aria-live="polite">
              {(['help', 'bill'] as const).map((kind) => {
                if (kind === 'bill' && o.payment !== 'unpaid') return null;
                const sent = o.waiting.includes(kind);
                return (
                  <Button
                    key={kind}
                    variant={sent ? 'tinted' : 'plain'}
                    icon={sent ? Check : kind === 'help' ? BellRing : ReceiptText}
                    disabled={sent || busy}
                    onClick={() => void ring(kind)}
                  >
                    {sent
                      ? kind === 'help'
                        ? 'Đã gọi nhân viên'
                        : 'Đã nhờ tính tiền'
                      : serviceKinds[kind]}
                  </Button>
                );
              })}
            </div>
          )}
          {table && (
            <Link className="btn b-green" to={'/goi-mon/' + table}>
              <ArrowLeft size={18} />
              Gọi thêm món
            </Link>
          )}
        </div>
      </Panel>
    </main>
  );
}
