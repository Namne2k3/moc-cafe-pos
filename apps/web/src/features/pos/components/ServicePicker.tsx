import type { Catalog, Order, TicketPage } from '#shared/model';
import type { Draft } from '@/features/cart/hooks/useCart';
import { Button } from '@/shared/ui/Button';
import { Select } from '@/shared/ui/Fields';
import { Tabs } from '@/shared/ui/Navigation';
import { Armchair, Bike, ShoppingBag } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

type Props = {
  draft: Draft;
  update: (data: Partial<Draft>) => void;
  data: Catalog;
  tickets: TicketPage | undefined;
  tableOrders: Order[];
};

export function ServicePicker({ draft, update, data, tickets, tableOrders }: Props) {
  const navigate = useNavigate();
  return (
    <>
      <Tabs
        className="service-tabs"
        value={draft.service}
        onChange={(service) =>
          update({ service, table_id: service === 'table' ? draft.table_id : null })
        }
        items={[
          [
            'table',
            <>
              <Armchair size={16} />
              Tại quán
            </>,
          ],
          [
            'takeaway',
            <>
              <ShoppingBag size={16} />
              Mang đi
            </>,
          ],
          [
            'delivery',
            <>
              <Bike size={16} />
              Giao hàng
            </>,
          ],
        ]}
      />
      {draft.service === 'table' && (
        <div className="row-flex">
          <Select
            value={draft.table_id || ''}
            aria-label="Bàn phục vụ"
            onValue={(v) => update({ table_id: v || null })}
          >
            <option value="">Chọn bàn phục vụ</option>
            {data.tables
              .filter((t) => t.active)
              .map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name} · {t.area}
                  {tickets?.orders.some((o) => o.table_id === t.id) ? ' · Có khách' : ''}
                </option>
              ))}
          </Select>
          {!!tableOrders.length && (
            <Button size="sm" variant="tinted" onClick={() => navigate('/ban?table=' + draft.table_id)}>
              {tableOrders.length} đơn
            </Button>
          )}
        </div>
      )}
    </>
  );
}
