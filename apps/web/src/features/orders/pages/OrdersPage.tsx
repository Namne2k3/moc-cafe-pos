import { methods, paymentLabels, states, type Order } from '#shared/model';
import { downloadOrderPage } from '@/features/orders/api/orders.api';
import { useOrderQuery, useOrders } from '@/features/orders/hooks/useOrdersQueries';
import { messageFor } from '@/shared/api/error';
import { download } from '@/shared/lib/files';
import { days, fullDate, nameOf, pageSize, time, type Range } from '@/shared/lib/format';
import { notify } from '@/shared/lib/notify';
import { useCafe } from '@/shared/session/cafe-context';
import { Button, IconButton } from '@/shared/ui/Button';
import { DateControl } from '@/shared/ui/DateControl';
import { Loading } from '@/shared/ui/Feedback';
import { PageHead, Panel } from '@/shared/ui/Layout';
import { Pager, Tabs } from '@/shared/ui/Navigation';
import { SearchBox } from '@/shared/ui/SearchBox';
import { CalendarX2, Plus } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { OrderList } from '../components/OrderList';
import { OrderModal } from '../components/OrderModal';

const statuses = [
  ['all', 'Tất cả'],
  ['active', 'Đang mở'],
  ['pending', 'Chờ duyệt'],
  ['unpaid', 'Chưa thanh toán'],
  ['paid', 'Đã thu'],
  ['refunded', 'Đã hoàn'],
  ['cancelled', 'Đã hủy'],
] as const;

export default function Orders() {
  const c = useCafe(),
    navigate = useNavigate();
  const [params] = useSearchParams();
  const [q, setQ] = useState(params.get('q') || '');
  const [status, setStatus] = useState(params.get('status') || (c.till ? 'all' : 'active'));
  const [offset, setOffset] = useState(0);
  useEffect(() => {
    const next = params.get('status');
    setStatus(next && statuses.some(([s]) => s === next) ? next : c.till ? 'all' : 'active');
    setQ(params.get('q') || '');
    setOffset(0);
  }, [params, c.till]);
  const [range, setRange] = useState<Range | null>(null);
  const [selected, set] = useState<string>();
  const query = useOrderQuery(range, status, q);
  const { data, error } = useOrders(query, offset);
  const [saving, save] = useState(false);
  async function exportRows() {
    save(true);
    try {
      const rows: Order[] = [];
      let n = 0;
      do {
        const page = await downloadOrderPage(query, rows.length);
        n = page.total;
        rows.push(...page.orders);
        if (!page.orders.length) break;
      } while (rows.length < n);
      download('don-hang', [
        [
          'Đơn',
          'Ngày',
          'Giờ',
          'Bàn',
          'Khách',
          'Trạng thái',
          'Thanh toán',
          'Trước giảm',
          'Giảm',
          'Tổng',
          'Phương thức',
          'Người tạo',
          'Ghi chú',
        ],
        ...rows.map((o) => [
          o.number,
          fullDate(o.created_at),
          time(o.created_at),
          nameOf(o),
          o.customer_name || o.guest,
          states[o.state],
          paymentLabels[o.payment],
          o.subtotal,
          o.discount,
          o.total,
          o.payments.map((p) => methods[p.method]).join(' + '),
          o.creator,
          o.note,
        ]),
      ]);
    } catch (e) {
      notify(messageFor(e), 'error');
    } finally {
      save(false);
    }
  }
  return (
    <>
      <PageHead
        title="Đơn hàng"
        sub={c.active_orders + ' đơn đang mở · ' + c.pending + ' đơn QR chờ duyệt'}
      >
        {c.manage && (
          <Button busy={saving} onClick={exportRows}>
            Xuất CSV
          </Button>
        )}
        {c.sales && (
          <Button icon={Plus} variant="green" onClick={() => navigate('/ban-hang')}>
            Tạo đơn hàng
          </Button>
        )}
      </PageHead>
      <Tabs
        value={status}
        items={c.till ? statuses : statuses.slice(1, 4)}
        onChange={(v) => {
          setStatus(v);
          setOffset(0);
        }}
      />
      <Panel>
        <div className="toolbar push mb-3">
          <SearchBox
            placeholder="Mã đơn, tên khách, tên bàn…"
            value={q}
            onValue={(v) => {
              setQ(v);
              setOffset(0);
            }}
          />
          <div className="actions">
            {range ? (
              <>
                <DateControl
                  value={range}
                  onChange={(r) => {
                    setRange(r);
                    setOffset(0);
                  }}
                />
                <IconButton
                  label="Bỏ lọc ngày"
                  icon={CalendarX2}
                  onClick={() => {
                    setRange(null);
                    setOffset(0);
                  }}
                />
              </>
            ) : (
              <Button
                icon={CalendarX2}
                onClick={() => {
                  setRange(days(7));
                  setOffset(0);
                }}
              >
                Tất cả thời gian
              </Button>
            )}
          </div>
        </div>
        {!data ? (
          <Loading error={error} />
        ) : (
          <>
            <OrderList rows={data.orders} open={(o) => set(o.id)} />
            <Pager
              offset={offset}
              setOffset={setOffset}
              count={data.orders.length}
              limit={pageSize}
              total={data.total}
            />
          </>
        )}
      </Panel>
      {selected && <OrderModal key={selected} orderId={selected} onClose={() => set(undefined)} />}
    </>
  );
}
