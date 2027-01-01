import { optionName } from '#shared/domain';
import type { Product } from '#shared/model';
import { money } from '@/shared/lib/format';
import { IconButton } from '@/shared/ui/Button';
import { Empty } from '@/shared/ui/Feedback';
import { Steps } from '@/shared/ui/Navigation';
import { Photo } from '@/shared/ui/Photo';
import { Pencil, ShoppingBasket, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { type Cart } from '../hooks/useCart';
import { ItemEditor } from './ItemEditor';

export function CartLines({ cart, products }: { cart: Cart; products: Product[] }) {
  const [selected, select] = useState<number>();
  const editing =
    selected == null ? null : products.find((p) => p.id === cart.lines[selected]?.product_id);
  return (
    <div className="cart-lines">
      {cart.lines.length ? (
        cart.lines.map((l, i) => (
          <div className="cart-line" key={i}>
            <Photo src={l.photo} size={52} />
            <div className="grow">
              <div className="row-flex">
                <button className="edit-item" onClick={() => select(i)}>
                  {l.name}
                  {optionName(l) ? ' · ' + optionName(l) : ''} <Pencil size={12} />
                </button>
                <span className="num">{money(l.qty * l.price)}</span>
              </div>
              {!!l.note && <div className="line-note">{l.note}</div>}
              <div className="row-flex cart-qty">
                <Steps
                  value={l.qty}
                  onValue={(qty) => cart.change(i, { ...cart.draft.items[i], qty })}
                />
                <IconButton
                  label={'Xóa ' + l.name}
                  size="sm"
                  icon={Trash2}
                  onClick={() => cart.change(i, { ...cart.draft.items[i], qty: 0 })}
                />
              </div>
            </div>
          </div>
        ))
      ) : (
        <Empty
          title="Chưa chọn món"
          icon={ShoppingBasket}
          sub="Nhấn dấu + để thêm nhanh hoặc chọn ảnh để tùy chỉnh món."
        />
      )}
      {editing && selected != null && (
        <ItemEditor
          item={editing}
          line={cart.lines[selected]}
          onSave={(v) => cart.change(selected, v)}
          onClose={() => select(undefined)}
        />
      )}
    </div>
  );
}
