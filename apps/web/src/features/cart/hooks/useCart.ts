import { displayPrice } from '#shared/domain';
import type { CartLine, Line, Product } from '#shared/model';
import { uuid } from '@/shared/lib/uuid';
import { useEffect, useState } from 'react';

export type Draft = {
  items: CartLine[];
  note: string;
  guest: string;
  key: string;
  service: 'table' | 'takeaway' | 'delivery';
  table_id: string | null;
};

export function fresh(table: string | null = null): Draft {
  return {
    items: [],
    note: '',
    guest: '',
    key: uuid(),
    service: table ? 'table' : 'takeaway',
    table_id: table,
  };
}

export function useCart(scope: string, products: Product[], table: string | null = null) {
  const key = 'moc-cart:' + scope;
  const [draft, set] = useState<Draft>(() => {
    try {
      const saved = sessionStorage.getItem(key);
      if (saved) return JSON.parse(saved);
    } catch {}
    return fresh(table);
  });
  useEffect(() => {
    try {
      sessionStorage.setItem(key, JSON.stringify(draft));
    } catch {}
  }, [draft, key]);
  const update = (data: Partial<Draft>) => set((prev) => ({ ...prev, ...data, key: uuid() }));
  const reset = () => set(fresh(table));
  const qty = draft.items.reduce((s, l) => s + l.qty, 0);
  const lines: Line[] = draft.items.map((l) => {
    const p = products.find((p) => p.id === l.product_id);
    return {
      ...l,
      name: p?.name || 'Món không còn trên thực đơn',
      photo: p?.photo || '',
      price: p ? displayPrice(p, l) : 0,
    };
  });
  const subtotal = lines.reduce((s, l) => s + l.qty * l.price, 0);
  const change = (index: number, line: CartLine) => {
    const items = draft.items.slice();
    if (!line.qty) items.splice(index, 1);
    else items[index] = line;
    update({ items });
  };
  const add = (line: CartLine) => {
    const i = draft.items.findIndex(
      (v) =>
        v.product_id === line.product_id &&
        v.variant === line.variant &&
        JSON.stringify(v.extras || []) === JSON.stringify(line.extras || []) &&
        v.note === line.note &&
        v.qty + line.qty <= 100,
    );
    if (i < 0) update({ items: [...draft.items, line] });
    else change(i, { ...line, qty: line.qty + draft.items[i].qty });
  };
  const invalid = draft.items.some((l) => {
    const p = products.find((p) => p.id === l.product_id);
    return (
      !p?.active ||
      p.available === 0 ||
      !!l.extras?.some((name) => !p.toppings?.some((t) => t.name === name && t.available !== false)) ||
      !!(l.variant && !p.variants.some((v) => v.name === l.variant))
    );
  });
  return { draft, update, add, qty, subtotal, lines, change, reset, invalid };
}

export type Cart = ReturnType<typeof useCart>;
