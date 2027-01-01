import { OrderList } from '@/features/orders/components/OrderList';
import { OrderModal } from '@/features/orders/components/OrderModal';
import { useLatestOrders } from '@/features/orders/hooks/useOrdersQueries';
import { Loading } from '@/shared/ui/Feedback';
import { Panel } from '@/shared/ui/Layout';
import { ChevronRight } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';

export function Latest() {
  const { data, error } = useLatestOrders();
  const [selected, set] = useState<string>();
  return (
    <Panel
      className="recent-box"
      title="Đơn hàng gần đây"
      extra={
        <Link className="text-link" to="/don-hang">
          Tất cả đơn <ChevronRight size={15} />
        </Link>
      }
    >
      {!data ? (
        <Loading short error={error} />
      ) : (
        <OrderList rows={data.orders} open={(o) => set(o.id)} simple />
      )}
      {selected && <OrderModal orderId={selected} onClose={() => set(undefined)} />}
    </Panel>
  );
}
