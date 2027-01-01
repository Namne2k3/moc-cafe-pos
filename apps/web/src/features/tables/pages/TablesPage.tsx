import { type Reservation } from '#shared/model';
import { useCatalog } from '@/features/catalog/hooks/useCatalogQueries';
import { OrderModal } from '@/features/orders/components/OrderModal';
import { PaymentPanel } from '@/features/orders/components/PaymentPanel';
import { useActiveOrders } from '@/features/orders/hooks/useOrdersQueries';
import { useReservations } from '@/features/tables/hooks/useTablesQueries';
import { money } from '@/shared/lib/format';
import { useCafe } from '@/shared/session/cafe-context';
import { Button } from '@/shared/ui/Button';
import { Empty, Loading } from '@/shared/ui/Feedback';
import { Select } from '@/shared/ui/Fields';
import { PageHead, Panel } from '@/shared/ui/Layout';
import { Modal } from '@/shared/ui/Modal';
import { Tabs } from '@/shared/ui/Navigation';
import { State } from '@/shared/ui/Status';
import {
  Armchair,
  CalendarDays,
  ChevronRight,
  Edit3,
  ExternalLink,
  Plus,
  QrCode,
  Wallet,
} from 'lucide-react';
import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { BookingRow } from '../components/BookingRow';
import { QRCards } from '../components/QRCards';
import { Reserve } from '../components/Reserve';
import { ServiceCalls } from '../components/ServiceCalls';
import { TableForm } from '../components/TableForm';
import { TableGrid } from '../components/TableGrid';

export default function Tables() {
  const c = useCafe(),
    navigate = useNavigate();
  const [params] = useSearchParams();
  const { data, error } = useCatalog();
  const { data: active } = useActiveOrders(15000);
  const { data: bookings } = useReservations();
  const [tab, tabSet] = useState('tables');
  const [area, setArea] = useState('');
  const [selected, select] = useState<string | null>(params.get('table'));
  const [orderId, setOrder] = useState<string>();
  const [reservation, editReservation] = useState<Reservation>();
  const [mode, set] = useState<'edit' | 'qr' | 'all' | 'reserve' | 'pay' | null>(null);
  const [newTable, setNew] = useState(false);
  if (!data || !active || !bookings) return <Loading error={error} />;
  const tables = data.tables;
  const open = tables.filter((t) => t.active);
  const table = tables.find((t) => t.id === selected);
  const rows = active.orders.filter((o) => o.table_id === selected);
  const unpaid = rows.filter((o) => o.payment === 'unpaid' && o.state !== 'pending');
  const upcoming = bookings.filter((r) => ['arrived', 'booked'].includes(r.state));
  const free = open.filter(
    (t) =>
      !active.orders.some((o) => o.table_id === t.id) &&
      !upcoming.some((r) => r.table_id === t.id && r.state === 'arrived'),
  ).length;
  const close = () => {
    set(null);
    editReservation(undefined);
    setNew(false);
  };
  const closeTable = () => {
    select(null);
    if (params.has('table')) navigate('/ban', { replace: true });
  };
  const edit = (r: Reservation) => {
    editReservation(r);
    set('reserve');
  };
  return (
    <>
      <PageHead
        title="Bàn & đặt chỗ"
        sub={free + ' / ' + open.length + ' bàn trống · ' + upcoming.length + ' lịch đặt đang mở'}
      >
        {!!open.length && (
          <Button icon={QrCode} onClick={() => set('all')}>
            In QR
          </Button>
        )}
        {c.manage && (
          <Button
            icon={Plus}
            onClick={() => {
              setNew(true);
              set('edit');
            }}
          >
            Thêm bàn
          </Button>
        )}
        <Button
          variant="green"
          icon={CalendarDays}
          disabled={!open.length}
          onClick={() => set('reserve')}
        >
          Đặt bàn
        </Button>
      </PageHead>
      <ServiceCalls open={setOrder} />
      {c.shop.booking_enabled && tab === 'reservations' && (
        <Panel>
          <div className="row-flex">
            <div>
              <strong>Khách tự đặt bàn</strong>
              <p className="sub">Chia sẻ đường dẫn khi khách có thể truy cập máy chủ.</p>
            </div>
            <a
              href={c.session.public_url + '/dat-ban'}
              target="_blank"
              rel="noreferrer"
              className="text-link"
            >
              Mở trang đặt bàn <ExternalLink size={16} />
            </a>
          </div>
        </Panel>
      )}
      <div className="toolbar push">
        <Tabs
          items={[
            ['tables', 'Sơ đồ bàn'],
            ['reservations', 'Lịch đặt · ' + upcoming.length],
          ]}
          value={tab}
          onChange={tabSet}
        />
        {tab === 'tables' && (
          <Select aria-label="Khu vực" value={area} onValue={setArea}>
            <option value="">Tất cả khu vực</option>
            {[...new Set(tables.map((t) => t.area))].map((a) => (
              <option key={a}>{a}</option>
            ))}
          </Select>
        )}
      </div>
      {tab === 'tables' ? (
        tables.length ? (
          <TableGrid tables={tables} area={area} active={active} upcoming={upcoming} select={select} />
        ) : (
          <Panel>
            <Empty title="Chưa có bàn" icon={Armchair} />
          </Panel>
        )
      ) : (
        <Panel title="Lịch đặt bàn" sub="Từ hôm qua đến 90 ngày tới và lịch đang mở">
          {bookings.length ? (
            bookings.map((r) => <BookingRow key={r.id} r={r} edit={() => edit(r)} />)
          ) : (
            <Empty icon={CalendarDays} title="Chưa có lịch đặt" />
          )}
        </Panel>
      )}
      {table && !mode && !orderId && (
        <Modal title={table.name} sub={table.area + ' · ' + table.seats + ' chỗ'} onClose={closeTable}>
          <div className="stack">
            <div className="chip-row">
              {table.active && (
                <>
                  <Button icon={QrCode} size="sm" onClick={() => set('qr')}>
                    Mã QR
                  </Button>
                  <Button size="sm" icon={CalendarDays} onClick={() => set('reserve')}>
                    Đặt bàn
                  </Button>
                </>
              )}
              {c.manage && (
                <Button size="sm" icon={Edit3} onClick={() => set('edit')}>
                  Sửa bàn
                </Button>
              )}
            </div>
            {upcoming
              .filter((r) => r.table_id === table.id)
              .map((r) => (
                <BookingRow key={r.id} r={r} edit={() => edit(r)} />
              ))}
            <div className="link-list">
              {rows.map((o) => (
                <button key={o.id} onClick={() => setOrder(o.id)}>
                  #{o.number}
                  <State value={o.state} />
                  <span>{o.payment === 'paid' ? 'Đã thu' : money(o.total)}</span>
                  <ChevronRight size={16} />
                </button>
              ))}
            </div>
            {!rows.length && <Empty title="Không có đơn đang mở" icon={Armchair} />}
            {table.active && (
              <div className="order-actions">
                <Button
                  variant="green"
                  icon={Plus}
                  onClick={() => navigate('/ban-hang?ban=' + table.id)}
                >
                  Tạo đơn
                </Button>
                {c.till && unpaid.length > 0 && (
                  <Button variant="tinted" icon={Wallet} onClick={() => set('pay')}>
                    Thu {money(unpaid.reduce((s, o) => s + o.total, 0))}
                  </Button>
                )}
              </div>
            )}
          </div>
        </Modal>
      )}
      {mode === 'edit' && <TableForm table={newTable ? undefined : table} onClose={close} />}
      {mode === 'reserve' && (
        <Reserve tables={tables} table={table} reservation={reservation} onClose={close} />
      )}
      {(mode === 'all' || mode === 'qr') && (
        <QRCards tables={mode === 'all' ? open : table ? [table] : []} onClose={close} />
      )}
      {mode === 'pay' && (
        <Modal title="Thanh toán tại bàn" onClose={close}>
          {unpaid.length ? (
            <PaymentPanel
              key={unpaid.map((o) => o.id).join()}
              orders={unpaid}
              onPaid={close}
              onClose={close}
            />
          ) : (
            <Empty title="Đã thanh toán" />
          )}
        </Modal>
      )}
      {orderId && <OrderModal orderId={orderId} onClose={() => setOrder(undefined)} />}
    </>
  );
}
