import type { Customer } from '#shared/model';
import { useMember } from '@/features/customers/hooks/useCustomersQueries';
import { OrderModal } from '@/features/orders/components/OrderModal';
import { money, num, shortDate, stamp } from '@/shared/lib/format';
import { useCafe } from '@/shared/session/cafe-context';
import { Button } from '@/shared/ui/Button';
import { Empty, Loading } from '@/shared/ui/Feedback';
import { SummaryRow } from '@/shared/ui/Layout';
import { Modal } from '@/shared/ui/Modal';
import { Tabs } from '@/shared/ui/Navigation';
import { Chip, Paid } from '@/shared/ui/Status';
import { type Close } from '@/shared/ui/types';
import { Edit3 } from 'lucide-react';
import { useState } from 'react';

export function Member({ id, onClose, edit }: { id: string; edit: (c: Customer) => void } & Close) {
  const { manage } = useCafe();
  const { data, error } = useMember(id);
  const [tab, set] = useState('orders');
  const [selected, select] = useState<string>();
  if (!data)
    return (
      <Modal title="Thành viên" onClose={onClose}>
        <Loading short error={error} />
      </Modal>
    );
  const c = data.customer;
  return (
    <Modal
      title={c.name}
      sub={c.phone + (c.birthday ? ' · Sinh nhật ' + shortDate(c.birthday) : '')}
      onClose={onClose}
    >
      <div className="stack">
        <div className="row-flex">
          <Chip tone="green">{num(c.points)} điểm</Chip>
          {manage && (
            <Button size="sm" icon={Edit3} onClick={() => edit(c)}>
              Chỉnh sửa
            </Button>
          )}
        </div>
        <SummaryRow label={'Đã mua · ' + num(c.visits) + ' lần'}>{money(c.spent)}</SummaryRow>
        {c.note && <p className="muted">{c.note}</p>}
        <Tabs
          value={tab}
          onChange={set}
          items={[
            ['orders', 'Đơn hàng'],
            ['points', 'Lịch sử điểm'],
          ]}
        />
        {tab === 'orders' ? (
          data.history.length ? (
            <div className="link-list">
              {data.history.map((o) => (
                <button key={o.id} onClick={() => select(o.id)}>
                  <div className="grow">
                    #{o.number}
                    <div className="sub">{stamp(o.created_at)}</div>
                  </div>
                  <Paid value={o.payment} />
                  {money(o.total)}
                </button>
              ))}
            </div>
          ) : (
            <Empty title="Chưa có đơn" />
          )
        ) : data.points.length ? (
          data.points.map((p, i) => (
            <div key={i} className="row-flex">
              <div>
                <strong>
                  {p.reason} · #{p.number}
                </strong>
                <p className="sub">{stamp(p.created_at)}</p>
              </div>
              <Chip tone={p.delta > 0 ? 'green' : 'amber'}>
                {p.delta > 0 ? '+' : ''}
                {p.delta} điểm
              </Chip>
            </div>
          ))
        ) : (
          <Empty title="Chưa phát sinh điểm" />
        )}
      </div>
      {selected && <OrderModal orderId={selected} onClose={() => select(undefined)} />}
    </Modal>
  );
}
