import { num } from '@/shared/lib/format';
import { ArrowLeft, ArrowRight, Minus, Plus } from 'lucide-react';
import { type ReactNode } from 'react';
import { IconButton } from './Button';

export function Tabs<T extends string>({
  items,
  value,
  onChange,
  className = '',
}: {
  items: readonly (readonly [T, ReactNode])[];
  value: T;
  onChange: (v: T) => void;
  className?: string;
}) {
  return (
    <div className={'switch-tabs ' + className}>
      {items.map(([id, title]) => (
        <button
          type="button"
          key={id}
          className={value === id ? 'selected' : ''}
          aria-pressed={value === id}
          onClick={() => onChange(id)}
        >
          {title}
        </button>
      ))}
    </div>
  );
}

export function Steps({
  value,
  onValue,
  min = 0,
  max = 100,
}: {
  value: number;
  onValue: (n: number) => void;
  min?: number;
  max?: number;
}) {
  return (
    <div className="stepper">
      <IconButton
        icon={Minus}
        label="Giảm số lượng"
        size="sm"
        disabled={value <= min}
        onClick={() => onValue(value - 1)}
      />
      <strong>{value}</strong>
      <IconButton
        icon={Plus}
        label="Tăng số lượng"
        size="sm"
        disabled={value >= max}
        onClick={() => onValue(value + 1)}
      />
    </div>
  );
}

export function Pager({
  offset,
  setOffset,
  limit,
  total,
  count,
}: {
  offset: number;
  setOffset: (n: number) => void;
  limit: number;
  total?: number;
  count: number;
}) {
  if (!offset && count < limit) return null;
  return (
    <div className="pager">
      <span>
        {num(offset + 1)}–{num(offset + count)} {total !== undefined ? 'trong ' + num(total) : ''}
      </span>
      <IconButton
        label="Trang trước"
        icon={ArrowLeft}
        variant="plain"
        size="sm"
        disabled={!offset}
        onClick={() => setOffset(Math.max(0, offset - limit))}
      />
      <IconButton
        label="Trang sau"
        icon={ArrowRight}
        variant="plain"
        size="sm"
        onClick={() => setOffset(offset + limit)}
        disabled={total !== undefined ? offset + count >= total : count < limit}
      />
    </div>
  );
}
