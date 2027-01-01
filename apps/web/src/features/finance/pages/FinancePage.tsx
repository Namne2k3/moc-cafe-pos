import { type BankEvent } from '#shared/model';
import { useLedger } from '@/features/finance/hooks/useFinanceQueries';
import { days, money } from '@/shared/lib/format';
import { useCafe } from '@/shared/session/cafe-context';
import { Button } from '@/shared/ui/Button';
import { DateControl } from '@/shared/ui/DateControl';
import { Loading } from '@/shared/ui/Feedback';
import { PageHead, Stat } from '@/shared/ui/Layout';
import { Tabs } from '@/shared/ui/Navigation';
import { ArrowDownLeft, ArrowUpRight, CircleDollarSign, Plus, Wallet } from 'lucide-react';
import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { BankEvents } from '../components/BankEvents';
import { BankResolve } from '../components/BankResolve';
import { Bills } from '../components/Bills';
import { EntryForm } from '../components/EntryForm';
import { LedgerTable } from '../components/LedgerTable';
import { inflow, ledgerRows } from '../lib/cash-flow';

export default function Finance() {
  const c = useCafe();
  const [params, change] = useSearchParams();
  const tab = params.get('tab') || 'cash';
  const [range, setRange] = useState(days(7));
  const [add, toggle] = useState(false);
  const [selected, resolve] = useState<BankEvent>();
  const [q, search] = useState('');
  const { data: d, error } = useLedger(range);
  if (!d) return <Loading error={error} />;
  const sales = d.payments.reduce((s, p) => s + p.amount, 0);
  const received = d.entries.filter(inflow).reduce((s, e) => s + e.amount, 0);
  const spent = d.entries.filter((e) => !inflow(e)).reduce((s, e) => s + e.amount, 0);
  const rows = ledgerRows(d, q, tab);
  const tabs: [string, string][] = [
    ['cash', 'Toàn bộ'],
    ['drawer', 'Tiền mặt'],
    ['other', 'Thu chi khác'],
  ];
  if (c.manage) tabs.push(['bills', 'Phải trả'], ['bank', 'Đối soát ngân hàng']);
  return (
    <>
      <PageHead
        title="Sổ quỹ"
        sub={c.manage ? 'Dòng tiền thực nhận và thực chi của quán' : 'Giao dịch thuộc ca đang mở'}
      >
        <DateControl value={range} onChange={setRange} />
        <Button variant="green" icon={Plus} onClick={() => toggle(true)}>
          Lập phiếu
        </Button>
      </PageHead>
      <div className="stat-grid">
        <Stat icon={CircleDollarSign} title="Bán hàng sau hoàn" value={money(sales)} />
        <Stat icon={ArrowDownLeft} tone="blue" title="Thu khác & nộp quỹ" value={money(received)} />
        <Stat icon={ArrowUpRight} tone="amber" title="Chi & rút quỹ" value={money(spent)} />
        <Stat
          icon={Wallet}
          tone="violet"
          title="Dòng tiền ròng"
          value={money(sales + received - spent)}
        />
      </div>
      <Tabs
        items={tabs}
        value={tab}
        onChange={(v) => {
          change({ tab: v });
          search('');
        }}
      />
      {tab === 'bills' && c.manage ? (
        <Bills ledger={d} />
      ) : tab === 'bank' && c.manage ? (
        <BankEvents d={d} resolve={resolve} />
      ) : (
        <LedgerTable q={q} search={search} rows={rows} />
      )}
      {add && <EntryForm onClose={() => toggle(false)} />}
      {selected && <BankResolve event={selected} onClose={() => resolve(undefined)} />}
    </>
  );
}
