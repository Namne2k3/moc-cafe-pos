import { addDays, dateVN, fold, zone } from '#shared/domain';
import { services, type Order } from '#shared/model';

export type Range = { start: string; end: string };

const digits = new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 3 });

export const num = (n: number) => digits.format(n);

export const money = (n: number) => num(Math.round(n)) + ' ₫';

export const compact = (n: number) =>
  Math.abs(n) >= 1000000000
    ? num(+(n / 1e9).toFixed(1)) + ' tỷ'
    : Math.abs(n) >= 1000000
      ? num(+(n / 1e6).toFixed(1)) + ' tr'
      : Math.abs(n) >= 1000
        ? num(+(n / 1e3).toFixed(1)) + 'K'
        : num(n);

export const displayDate = (
  date: string | number | Date = new Date(),
  opts: Intl.DateTimeFormatOptions = {},
) => new Intl.DateTimeFormat('vi-VN', { timeZone: zone, ...opts }).format(new Date(date));

export const time = (date: string | number | Date = new Date()) =>
  displayDate(date, { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });

export const shortDate = (date: string | Date) =>
  displayDate(date, { day: '2-digit', month: '2-digit' });

export const fullDate = (date: string | Date) =>
  displayDate(date, { day: '2-digit', month: '2-digit', year: 'numeric' });

export const stamp = (date: string) => shortDate(date) + ' · ' + time(date);

export const longDate = (date?: string) => {
  const v = displayDate(date, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  return v[0].toUpperCase() + v.slice(1);
};

export const localInput = (date: string | number | Date = new Date()) => dateVN(date) + 'T' + time(date);

export const instant = (input: string) => new Date(input + ':00+07:00').toISOString();

export const days = (n = 7): Range => ({ start: addDays(dateVN(), 1 - n), end: dateVN() });

export const periodQuery = (r: Range) => '?start=' + r.start + '&end=' + r.end;

export const nameOf = (o: Pick<Order, 'table_name' | 'service'>) => o.table_name || services[o.service];

export const initials = (s: string) =>
  s
    .trim()
    .split(/\s+/)
    .slice(-2)
    .map((x) => x[0])
    .join('')
    .toUpperCase();

export const matches = (search: string, ...values: (string | undefined | null)[]) =>
  fold(values.filter(Boolean).join(' ')).includes(fold(search));

export const pick = <T extends object>(o: T, keys: (keyof T)[]) =>
  Object.fromEntries(keys.map((k) => [k, o[k]]));

export const pageSize = 40;

export function relative(date: string, now = Date.now()) {
  const m = Math.max(0, Math.floor((now - Date.parse(date)) / 60000));
  return m < 1
    ? 'Vừa xong'
    : m < 60
      ? m + ' phút'
      : m < 1440
        ? Math.floor(m / 60) + ' giờ ' + (m % 60) + ' phút'
        : shortDate(date);
}
