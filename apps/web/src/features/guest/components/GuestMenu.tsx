import { CartDrawer } from '@/features/cart/components/CartDrawer';
import { CartLines } from '@/features/cart/components/CartLines';
import { MenuGrid } from '@/features/cart/components/MenuGrid';
import { useCart } from '@/features/cart/hooks/useCart';
import { guestApi } from '@/features/guest/api/guest.api';
import { useGuestMenu } from '@/features/guest/hooks/useGuestQueries';
import { useAction } from '@/shared/hooks/useAction';
import { money } from '@/shared/lib/format';
import { Button } from '@/shared/ui/Button';
import { Banner, Loading } from '@/shared/ui/Feedback';
import { Area, Input } from '@/shared/ui/Fields';
import { PageHead, SummaryRow } from '@/shared/ui/Layout';
import { Logo } from '@/shared/ui/Logo';
import { Chip } from '@/shared/ui/Status';
import { ArrowRight, Send } from 'lucide-react';
import { useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';

export function GuestMenu({ token }: { token: string }) {
  const { data, error } = useGuestMenu(token);
  const cart = useCart('guest:' + token, data?.products || []);
  const { busy, run } = useAction();
  const navigate = useNavigate();
  const last = sessionStorage.getItem('last:' + token);
  useEffect(() => {
    if (data) document.title = 'Gọi món · ' + data.name;
  }, [data]);
  if (!data) return <Loading error={error} />;
  const place = async () => {
    const r = await run(
      guestApi.order(token),
      {
        items: cart.draft.items,
        note: cart.draft.note,
        guest: cart.draft.guest,
        expected_total: cart.subtotal,
      },
      undefined,
      cart.draft.key,
    );
    if (r) {
      cart.reset();
      sessionStorage.setItem('table:' + r.tracking, token);
      sessionStorage.setItem('last:' + token, r.tracking);
      navigate('/theo-doi/' + r.tracking);
    }
  };
  return (
    <main className="guest-wrap">
      <header className="guest-bar">
        <Logo small />
        <div className="grow">
          <h2>{data.name}</h2>
          <div className="sub">{data.address}</div>
        </div>
        <Chip tone="green">{data.table_name}</Chip>
      </header>
      <div className="pos-layout">
        <div className="pos-menu">
          <PageHead title="Thực đơn">
            {last && (
              <Link className="text-link" to={'/theo-doi/' + last}>
                Đơn vừa gọi <ArrowRight size={16} />
              </Link>
            )}
          </PageHead>
          {data.demo && <Banner tone="blue">Quán mẫu · Bạn đang thử gọi món.</Banner>}
          {!data.open && (
            <Banner>Quán đang tạm ngừng nhận đơn qua QR. Vui lòng liên hệ nhân viên.</Banner>
          )}
          <MenuGrid products={data.products} cart={cart} guest disabled={!data.open} />
        </div>
        <CartDrawer title="Giỏ hàng" qty={cart.qty} total={cart.subtotal}>
          <div className="cart-box">
            <div className="cart-header">
              <div className="row-flex">
                <h2>Giỏ hàng</h2>
                <Chip tone="green">{data.table_name}</Chip>
              </div>
            </div>
            <CartLines cart={cart} products={data.products} />
            <div className="cart-bottom">
              <Input
                placeholder="Tên bạn (tùy chọn)"
                aria-label="Tên bạn"
                maxLength={64}
                value={cart.draft.guest}
                onValue={(guest) => cart.update({ guest })}
              />
              <Area
                placeholder="Ghi chú thêm cho quán"
                aria-label="Ghi chú"
                maxLength={500}
                value={cart.draft.note}
                onValue={(note) => cart.update({ note })}
              />
              <SummaryRow label="Tổng tiền" strong>
                {money(cart.subtotal)}
              </SummaryRow>
              <Button
                size="lg"
                variant="green"
                busy={busy}
                icon={Send}
                disabled={!data.open || !cart.qty || cart.invalid}
                onClick={place}
              >
                Gửi đơn · {cart.qty} món
              </Button>
            </div>
          </div>
        </CartDrawer>
      </div>
    </main>
  );
}
