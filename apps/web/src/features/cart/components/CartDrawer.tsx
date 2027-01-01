import { money } from '@/shared/lib/format';
import { ChevronDown, ChevronUp, ShoppingBag } from 'lucide-react';
import { useEffect, useState } from 'react';

export function CartDrawer({
  title,
  qty,
  total,
  children,
}: {
  title: string;
  qty: number;
  total: number;
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (qty === 0) setOpen(false);
  }, [qty]);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !document.querySelector('dialog[open]')) setOpen(false);
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, []);
  return (
    <>
      <button className="mobile-cart-button" onClick={() => setOpen(true)}>
        <ShoppingBag size={20} />
        <span>
          {title} · {qty} món
        </span>
        <b>{money(total)}</b>
        <ChevronUp size={18} />
      </button>
      {open && <button aria-label="Đóng giỏ" className="cart-scrim" onClick={() => setOpen(false)} />}
      <aside className={'cart-outer' + (open ? ' show-cart' : '')}>
        <button className="cart-collapse" onClick={() => setOpen(false)}>
          <ChevronDown size={18} /> Tiếp tục chọn món
        </button>
        {children}
      </aside>
    </>
  );
}
