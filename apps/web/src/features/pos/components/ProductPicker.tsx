import type { Product } from '#shared/model';
import { MenuGrid } from '@/features/cart/components/MenuGrid';
import type { Cart } from '@/features/cart/hooks/useCart';
import { useCafe } from '@/shared/session/cafe-context';
import { Button } from '@/shared/ui/Button';
import { Banner } from '@/shared/ui/Feedback';
import { PageHead } from '@/shared/ui/Layout';
import { Chip } from '@/shared/ui/Status';
import { ArrowRight, ReceiptText } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

type Props = { products: Product[]; cart: Cart };

export function ProductPicker({ products, cart }: Props) {
  const navigate = useNavigate();
  const c = useCafe();
  return (
    <div className="pos-menu">
      <PageHead
        title="Bán hàng"
        sub={products.filter((p) => p.active && p.available !== 0).length + ' món đang phục vụ'}
      >
        <Button icon={ReceiptText} onClick={() => navigate('/don-hang?status=active')}>
          Đơn mở <Chip tone="green">{c.active_orders}</Chip>
        </Button>
      </PageHead>
      {!c.shift && (
        <Banner>
          Quán chưa mở ca.{' '}
          {c.till ? (
            <button className="text-link" onClick={c.openShift}>
              Mở ca ngay <ArrowRight size={16} />
            </button>
          ) : (
            'Liên hệ thu ngân để bắt đầu bán.'
          )}
        </Banner>
      )}
      <MenuGrid products={products} cart={cart} />
    </div>
  );
}
