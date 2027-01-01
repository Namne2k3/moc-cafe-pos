import { fold, roundQty } from '#shared/domain';
import type { Ingredient, Inventory, PurchaseLine } from '#shared/model';

export interface InvoiceRow {
  label: string;
  unit: string;
  quantity: number;
  amount: number;
}

export interface PurchaseFile {
  supplier: string;
  tax: string;
  series: string;
  number: string;
  day: string;
  total: number;
  rows: InvoiceRow[];
}

function child(parent: Element, key: string) {
  const candidates = Array.from(parent.children).filter((el) => el.localName === key);
  if (candidates.length !== 1) throw Error('Không tìm được duy nhất một trường ' + key + '.');
  return candidates[0];
}

function value(parent: Element, key: string, fallback?: string) {
  if (fallback !== undefined && !Array.from(parent.children).some((el) => el.localName === key))
    return fallback;
  const text = child(parent, key).textContent?.trim();
  if (!text && fallback !== undefined) return fallback;
  if (!text || text.length > 500) throw Error('Trường ' + key + ' bị thiếu hoặc quá dài.');
  return text;
}

function number(parent: Element, key: string) {
  const text = value(parent, key);
  if (!/^\d{1,12}(?:\.\d{1,6})?$/.test(text))
    throw Error('Dòng có ' + key + ' không hợp lệ hoặc âm. Chỉ hỗ trợ phiếu mua thông thường.');
  return Number(text);
}

// Only parse the local file. No XML, customer block, signature or attachment is
// uploaded. This is data entry assistance, not a digital-signature verifier.
export function parsePurchase(text: string): PurchaseFile {
  if (text.length > 2 * 1024 * 1024 || /<!DOCTYPE|<!ENTITY/i.test(text))
    throw Error('XML vượt 2 MB hoặc chứa khai báo không hỗ trợ.');
  const xml = new DOMParser().parseFromString(text, 'application/xml');
  if (xml.getElementsByTagName('parsererror').length) throw Error('Tệp XML không đọc được.');
  const docs = xml.getElementsByTagNameNS('*', 'DLHDon');
  if (docs.length !== 1) throw Error('Chọn tệp XML chứa đúng một hóa đơn điện tử.');
  const header = child(docs[0], 'TTChung');
  const body = child(docs[0], 'NDHDon');
  const seller = child(body, 'NBan');
  const day = value(header, 'NLap').slice(0, 10);
  if (
    !/^\d{4}-\d{2}-\d{2}$/.test(day) ||
    !Number.isFinite(Date.parse(day)) ||
    new Date(day).toISOString().slice(0, 10) !== day
  )
    throw Error('Ngày lập hóa đơn không hợp lệ.');
  const currency = value(header, 'DVTTe', 'VND').toUpperCase();
  if (!['VND', 'VNĐ'].includes(currency)) throw Error('Hiện chỉ nhập được hóa đơn bằng đồng Việt Nam.');
  if (Array.from(header.children).some((x) => x.localName === 'TTHDLQuan'))
    throw Error('Hóa đơn điều chỉnh hoặc thay thế cần đối chiếu riêng.');
  const tax = value(seller, 'MST').replace(/[\s.-]/g, '');
  const series = (value(header, 'KHMSHDon', '') + value(header, 'KHHDon'))
    .replace(/\s/g, '')
    .toUpperCase();
  const no = value(header, 'SHDon').replace(/^0+(?=\d)/, '');
  if (!/^\d{10,13}$/.test(tax) || !/^[A-Z0-9/-]{2,30}$/.test(series) || !/^\d{1,20}$/.test(no))
    throw Error('Kiểm tra mã số thuế, ký hiệu và số hóa đơn.');
  const rows: InvoiceRow[] = [];
  for (const el of Array.from(child(body, 'DSHHDVu').children)) {
    if (el.localName !== 'HHDVu') continue;
    const type = value(el, 'TChat', '1');
    if (type === '4') continue;
    if (!['1', '2'].includes(type))
      throw Error('Hóa đơn có dòng điều chỉnh hoặc chiết khấu riêng. Vui lòng nhập phiếu có đối chiếu.');
    const qty = number(el, 'SLuong');
    const label = value(el, 'THHDVu');
    const unit = value(el, 'DVTinh');
    if (qty <= 0 || label.length > 250 || unit.length > 30)
      throw Error('Kiểm tra đơn vị và số lượng của ' + label.slice(0, 80) + '.');
    rows.push({ label, unit, quantity: qty, amount: number(el, 'ThTien') });
  }
  const total = number(child(body, 'TToan'), 'TgTTTBSo');
  if (!Number.isSafeInteger(total) || total > 1000000000 || !rows.length || rows.length > 100)
    throw Error('Cần 1–100 dòng hàng, tổng tiền nguyên đồng và tối đa 1 tỷ đồng.');
  return { supplier: value(seller, 'Ten'), series, tax, number: no, day, total, rows };
}

const units: Record<string, [string, number]> = {
  g: ['mass', 1],
  gram: ['mass', 1],
  gam: ['mass', 1],
  kg: ['mass', 1000],
  kilogram: ['mass', 1000],
  ml: ['volume', 1],
  l: ['volume', 1000],
  lit: ['volume', 1000],
  liter: ['volume', 1000],
};

export function factorFor(row: InvoiceRow, item?: Ingredient) {
  if (!item) return 0;
  const from = fold(row.unit),
    to = fold(item.unit);
  if (from === to) return 1;
  const a = units[from],
    b = units[to];
  if (a && b && a[0] === b[0]) return a[1] / b[1];
  return 0;
}

export function mapPurchase(file: PurchaseFile, data: Inventory) {
  const previous = data.purchases.filter(
    (p) => p.invoice_ref?.startsWith(file.tax + ':') && p.state !== 'cancelled',
  );
  const history = previous.flatMap((p) => p.lines);
  const supplier = data.suppliers.find(
    (s) => s.active && (s.id === previous[0]?.supplier_id || fold(s.name) === fold(file.supplier)),
  );
  const basis = file.rows.reduce((sum, row) => sum + row.amount, 0);
  let cumulative = 0,
    used = 0;
  const lines = file.rows.map((row): PurchaseLine => {
    const mapped = history.find(
      (l) =>
        l.source && fold(l.source.label) === fold(row.label) && fold(l.source.unit) === fold(row.unit),
    );
    const match = data.ingredients.find((i) => i.active && i.id === mapped?.ingredient_id);
    const exact = data.ingredients.filter((i) => i.active && fold(i.name) === fold(row.label));
    const item = match || (exact.length === 1 ? exact[0] : undefined);
    const factor = (match && mapped?.source ? mapped.source.factor : factorFor(row, item)) || 0;
    cumulative += row.amount;
    const target = basis ? Math.round((file.total * cumulative) / basis) : 0;
    const cost = target - used;
    used = target;
    return {
      ingredient_id: item?.id || '',
      quantity: roundQty(factor * row.quantity),
      expires_on: null,
      cost,
      source: { label: row.label, unit: row.unit, factor },
    };
  });
  return { supplier_id: supplier?.id || '', lines, basis };
}
