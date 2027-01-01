import { entryKinds, methods, type Entry, type Ledger } from '#shared/model';
import { matches } from '@/shared/lib/format';
export const inflow = (entry: Entry) => entry.kind === 'deposit' || entry.kind === 'income';
export function ledgerRows(d: Ledger, q: string, tab: string) {
  return [
    ...d.entries.map((e) => ({
      id: e.id,
      time: e.created_at,
      name: entryKinds[e.kind],
      category: e.category,
      note: e.note,
      actor: e.actor,
      method: e.method,
      amount: inflow(e) ? e.amount : -e.amount,
    })),
    ...d.payments.map((p) => ({
      id: p.id,
      time: p.created_at,
      name: p.amount >= 0 ? 'Bán hàng' : 'Hoàn tiền',
      category: 'Đơn #' + p.number,
      note: p.external_id ? 'SePay ' + p.external_id : '',
      actor: p.actor,
      method: p.method,
      amount: p.amount,
    })),
  ]
    .sort((a, b) => b.time.localeCompare(a.time))
    .filter(
      (e) =>
        matches(q, e.category, e.note, e.name, e.actor, methods[e.method]) &&
        (tab !== 'drawer' || e.method === 'cash') &&
        (tab !== 'other' || !['Bán hàng', 'Hoàn tiền'].includes(e.name)),
    );
}
