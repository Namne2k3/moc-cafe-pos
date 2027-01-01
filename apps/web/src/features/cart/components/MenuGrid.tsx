import type { Product } from '#shared/model';
import { matches, money } from '@/shared/lib/format';
import { IconButton } from '@/shared/ui/Button';
import { Empty } from '@/shared/ui/Feedback';
import { Tabs } from '@/shared/ui/Navigation';
import { SearchBox } from '@/shared/ui/SearchBox';
import { Coffee, Plus } from 'lucide-react';
import { useState } from 'react';
import { type Cart } from '../hooks/useCart';
import { ItemEditor } from './ItemEditor';

export function MenuGrid({
  products,
  cart,
  disabled = false,
  guest = false,
}: {
  products: Product[];
  cart: Cart;
  disabled?: boolean;
  guest?: boolean;
}) {
  const [q, setQ] = useState(''),
    [category, filter] = useState('');
  const [selected, select] = useState<Product>();
  const categories = Array.from(new Set(products.filter((p) => p.active).map((p) => p.category)));
  const items = products.filter(
    (p) =>
      p.active &&
      (!category || category === p.category) &&
      matches(q, p.name, p.category, p.description),
  );
  return (
    <div className="product-picker">
      <SearchBox value={q} onValue={setQ} placeholder="Tìm tên món…" />
      <Tabs
        className="outline categories"
        value={category}
        onChange={filter}
        items={[['', 'Tất cả'], ...categories.map((c) => [c, c] as const)]}
      />
      <div className="product-grid">
        {items.map((p) => {
          const sold = p.available === 0;
          const count = cart.lines.filter((l) => l.product_id === p.id).reduce((n, l) => n + l.qty, 0);
          return (
            <article
              key={p.id}
              className={'product-tile' + (count ? ' chosen' : '') + (sold ? ' sold-out' : '')}
            >
              <button
                className="product-body"
                type="button"
                aria-label={'Tùy chỉnh ' + p.name}
                disabled={sold || disabled}
                onClick={() => select(p)}
              >
                <div className="product-image">
                  {p.photo ? <img src={p.photo} alt="" loading="lazy" /> : <Coffee size={44} />}
                  {sold ? (
                    <span className="sold-label">Hết món</span>
                  ) : (
                    !!count && <span className="tile-count">{count}</span>
                  )}
                </div>
                <div className="tile-label">
                  <strong>{p.name}</strong>
                  <b>{money(p.price)}</b>
                </div>
              </button>
              {!sold && (
                <IconButton
                  className="add-item"
                  label={'Thêm ' + p.name}
                  size="sm"
                  icon={Plus}
                  variant={count ? 'green' : 'tinted'}
                  disabled={disabled}
                  onClick={() => cart.add({ product_id: p.id, variant: '', qty: 1, note: '' })}
                />
              )}
            </article>
          );
        })}
      </div>
      {!items.length && (
        <Empty
          icon={Coffee}
          title={products.length ? 'Không tìm thấy món' : 'Chưa có món đang bán'}
          sub={
            products.length
              ? 'Thử tên khác hoặc chọn tất cả nhóm món.'
              : guest
                ? 'Vui lòng hỏi nhân viên tại quầy.'
                : 'Thêm món ở Thực đơn hoặc dùng thực đơn gợi ý trên Tổng quan.'
          }
        />
      )}
      {selected && <ItemEditor item={selected} onSave={cart.add} onClose={() => select(undefined)} />}
    </div>
  );
}
