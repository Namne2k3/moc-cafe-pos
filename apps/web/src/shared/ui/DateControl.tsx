import { addDays, dateVN, span } from '#shared/domain';
import { days, fullDate, shortDate, type Range } from '@/shared/lib/format';
import { notify } from '@/shared/lib/notify';
import { CalendarDays, Check, ChevronDown } from 'lucide-react';
import { useState } from 'react';
import { Button } from './Button';
import { Input } from './Fields';
import { Form } from './Form';
import { Modal } from './Modal';

export function DateControl({ value, onChange }: { value: Range; onChange: (v: Range) => void }) {
  const [open, setOpen] = useState(false);
  const [draft, set] = useState(value);
  const today = dateVN(),
    yesterday = addDays(today, -1);
  const options: [string, Range][] = [
    ['Hôm nay', days(1)],
    ['Hôm qua', { start: yesterday, end: yesterday }],
    ['7 ngày qua', days(7)],
    ['30 ngày qua', days(30)],
    ['Tháng này', { start: today.slice(0, 8) + '01', end: today }],
  ];
  const title =
    options.find(([, r]) => r.start === value.start && r.end === value.end)?.[0] ||
    (value.start === value.end
      ? fullDate(value.start)
      : shortDate(value.start) + ' – ' + shortDate(value.end));
  function apply(range: Range) {
    if (!(span(range.start, range.end) > 0 && span(range.start, range.end) <= 366))
      return notify('Hãy chọn khoảng từ 1 đến 366 ngày.', 'error');
    onChange(range);
    setOpen(false);
  }
  return (
    <>
      <Button
        icon={CalendarDays}
        onClick={() => {
          set(value);
          setOpen(true);
        }}
        className="date-btn"
      >
        {title}
        <ChevronDown size={15} />
      </Button>
      {open && (
        <Modal title="Khoảng thời gian" size="sm" onClose={() => setOpen(false)}>
          <Form submit={() => apply(draft)}>
            <div className="date-list">
              {options.map(([label, r]) => (
                <button
                  type="button"
                  key={label}
                  className={title === label ? 'selected' : ''}
                  onClick={() => apply(r)}
                >
                  {label}
                  {title === label && <Check size={16} />}
                </button>
              ))}
            </div>
            <div className="grid2">
              <Input
                required
                label="Từ ngày"
                type="date"
                value={draft.start}
                onValue={(start) => set({ ...draft, start })}
              />
              <Input
                required
                label="Đến ngày"
                type="date"
                value={draft.end}
                onValue={(end) => set({ ...draft, end })}
              />
            </div>
            <Button type="submit" variant="green">
              Áp dụng
            </Button>
          </Form>
        </Modal>
      )}
    </>
  );
}
