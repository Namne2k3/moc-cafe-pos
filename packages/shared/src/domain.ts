import type { CartLine, Line, Need, Product, Promotion } from './model';

export const zone = 'Asia/Ho_Chi_Minh';
export function dateVN(input: Date | string | number = new Date()) {
  return new Date(new Date(input).valueOf() + 7 * 3600000).toISOString().slice(0, 10);
}
export function addDays(date: string, days: number) {
  return new Date(Date.parse(date + 'T00:00:00Z') + days * 86400000).toISOString().slice(0, 10);
}
export function span(start: string, end: string) {
  return Math.round((Date.parse(end) - Date.parse(start)) / 86400000) + 1;
}
export const fold = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[đĐ]/g, 'd')
    .toLowerCase()
    .trim();
export const normalizePhone = (value: string) => value.replace(/[.\s()-]/g, '').replace(/^\+84/, '0');
export const roundQty = (n: number) => Math.round(n * 1000) / 1000;
export function discountFor(
  promo: Pick<Promotion, 'kind' | 'value' | 'max_discount'>,
  subtotal: number,
) {
  const raw = promo.kind === 'percent' ? Math.floor((subtotal * promo.value) / 100) : promo.value;
  return Math.min(subtotal, raw, promo.max_discount || Infinity);
}
export class RuleError extends Error {}
export function requireRule(condition: unknown, msg: string): asserts condition {
  if (!condition) throw new RuleError(msg);
}
export const optionName = (line: Pick<CartLine, 'variant' | 'extras'>) =>
  [line.variant, ...(line.extras || [])].filter(Boolean).join(' + ');
export function displayPrice(product: Product, line: Pick<CartLine, 'variant' | 'extras'>) {
  return (
    product.price +
    (product.variants.find((v) => v.name === line.variant)?.extra || 0) +
    (product.toppings || [])
      .filter((t) => line.extras?.includes(t.name))
      .reduce((sum, t) => sum + t.extra, 0)
  );
}
export function quote(products: Product[], cart: CartLine[]) {
  const byId = new Map(products.map((p) => [p.id, p]));
  const combined = new Map<string, number>();
  const items: Line[] = cart.map((c) => {
    const product = byId.get(c.product_id);
    requireRule(product?.active, 'Có món vừa ngừng bán. Vui lòng chọn lại.');
    const v = product.variants.find((v) => v.name === c.variant);
    requireRule(!c.variant || v, 'Kích cỡ đã thay đổi. Vui lòng chọn lại.');
    for (const r of product.recipe || []) {
      const needed = Math.max(0.001, roundQty((r.quantity * (v?.factor ?? 100)) / 100)) * c.qty;
      combined.set(r.ingredient_id, roundQty((combined.get(r.ingredient_id) || 0) + needed));
    }
    const extras = c.extras || [];
    requireRule(extras.length === new Set(extras).size, 'Tùy chọn món bị lặp.');
    for (const name of extras) {
      const t = product.toppings?.find((t) => t.name === name);
      requireRule(t?.ingredient_id && t.quantity, 'Tùy chọn món vừa thay đổi. Vui lòng chọn lại.');
      combined.set(t.ingredient_id, roundQty((combined.get(t.ingredient_id) || 0) + t.quantity * c.qty));
    }
    return { ...c, name: product.name, photo: product.photo, price: displayPrice(product, c) };
  });
  const subtotal = items.reduce((s, l) => s + l.qty * l.price, 0);
  requireRule(subtotal > 0 && subtotal <= 1000000000, 'Tổng tiền đơn phải từ 1 đ đến 1 tỷ đồng.');
  const needs: Need[] = Array.from(combined, ([ingredient_id, quantity]) => ({
    ingredient_id,
    quantity,
  })).sort((a, b) => a.ingredient_id.localeCompare(b.ingredient_id));
  return { items, subtotal, needs };
}
export function lotCost(qty: number, cost: number, used: number) {
  requireRule(used > 0 && used <= qty && cost >= 0, 'Định lượng không hợp lệ.');
  if (used === qty) return cost;
  // Chia trên số nguyên phần nghìn, làm tròn 1 đồng, phần dư ở lại lô.
  const total = BigInt(Math.round(qty * 1000));
  return Number((BigInt(Math.round(used * 1000)) * BigInt(cost) + total / 2n) / total);
}
export const stockAdvice = (
  available: number,
  minimum: number,
  target: number,
  daily: number,
  days: number,
) => {
  const limit = Math.max(minimum, Math.ceil(daily * days));
  const low = available <= limit;
  return {
    low,
    recommend: low ? Math.max(0, Math.ceil(Math.max(target, daily * (days + 4), limit) - available)) : 0,
  };
};
export function shiftCash(opening: number, cashSales: number, inflow: number, outflow: number) {
  return opening + cashSales + inflow - outflow;
}
export function csv(rows: (string | number | null | undefined)[][]) {
  return (
    '\uFEFF' +
    rows
      .map((row) =>
        row
          .map((cell) => {
            if (typeof cell === 'number') return String(cell);
            let value = String(cell ?? '');
            // eslint-disable-next-line no-control-regex -- Phải loại cả ký tự điều khiển đứng trước công thức bảng tính.
            if (/^[\s\u0000-\u001f]*[=+@-]/.test(value)) value = "'" + value;
            return '"' + value.replaceAll('"', '""') + '"';
          })
          .join(','),
      )
      .join('\r\n')
  );
}
