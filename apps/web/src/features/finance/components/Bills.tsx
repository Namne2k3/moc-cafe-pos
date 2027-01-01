import { dateVN } from '#shared/domain';
import { type Bill, type ExpenseRule, type Ledger } from '#shared/model';
import { useInventory } from '@/features/inventory/hooks/useInventoryQueries';
import { fullDate, money } from '@/shared/lib/format';
import { Button, IconButton } from '@/shared/ui/Button';
import { Banner, Empty } from '@/shared/ui/Feedback';
import { Panel } from '@/shared/ui/Layout';
import { Chip } from '@/shared/ui/Status';
import { ArrowRight, CheckCircle2, Edit3, Plus, Repeat } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { PayBill } from './PayBill';
import { Recurring } from './Recurring';

export function Bills({ ledger: d }: { ledger: Ledger }) {
  const [row, set] = useState<ExpenseRule | null>();
  const [bill, pay] = useState<Bill>();
  const { data } = useInventory();
  const purchaseDue =
    data?.purchases.filter(
      (p) => p.state === 'received' && !p.paid_at && p.due_on && p.due_on <= dateVN(),
    ) || [];
  return (
    <>
      {!!purchaseDue.length && (
        <Banner>
          Có {purchaseDue.length} phiếu mua đến hạn, tổng{' '}
          {money(purchaseDue.reduce((s, p) => s + p.total, 0))}.{' '}
          <Link className="text-link" to="/kho?tab=receipts">
            Mở phiếu mua <ArrowRight size={16} />
          </Link>
        </Banner>
      )}
      <div className="grid2 align-start">
        <Panel title="Khoản phải trả" sub="Các kỳ chưa trả và khoản đã chi trong khoảng đã chọn">
          {d.bills.length ? (
            d.bills.map((b) => (
              <div key={b.id} className="ledger-line">
                <div className="grow">
                  <strong>{b.label}</strong>
                  <div className={'sub ' + (!b.paid_at && b.due_on <= dateVN() ? 'red-text' : '')}>
                    Hạn {fullDate(b.due_on)}
                  </div>
                </div>
                <strong>{money(b.amount)}</strong>
                {b.paid_at ? (
                  <Chip tone="green">Đã trả</Chip>
                ) : (
                  <Button size="sm" variant="tinted" onClick={() => pay(b)}>
                    Ghi chi
                  </Button>
                )}
              </div>
            ))
          ) : (
            <Empty title="Chưa có khoản phải trả" icon={CheckCircle2} />
          )}
        </Panel>
        <Panel
          title="Chi định kỳ"
          extra={
            <Button icon={Plus} size="sm" onClick={() => set(null)}>
              Thêm khoản
            </Button>
          }
        >
          {d.rules.length ? (
            d.rules.map((r) => (
              <div key={r.id} className="ledger-line">
                <div className="grow">
                  <strong>{r.label}</strong>
                  <div className="sub">
                    {r.active ? 'Ngày ' + r.due_day + ' hằng tháng' : 'Tạm dừng'}
                  </div>
                </div>
                <strong>{money(r.amount)}</strong>
                <IconButton label="Sửa khoản chi" icon={Edit3} onClick={() => set(r)} />
              </div>
            ))
          ) : (
            <Empty icon={Repeat} title="Chưa có khoản định kỳ" />
          )}
        </Panel>
      </div>
      {row !== undefined && <Recurring row={row || undefined} onClose={() => set(undefined)} />}
      {bill && <PayBill bill={bill} onClose={() => pay(undefined)} />}
    </>
  );
}
