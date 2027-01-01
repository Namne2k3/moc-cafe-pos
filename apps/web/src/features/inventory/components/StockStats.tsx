import type { Ingredient, Purchase } from '#shared/model';
import { money } from '@/shared/lib/format';
import { Stat } from '@/shared/ui/Layout';
import { AlertTriangle, CalendarClock, Package, Wallet } from 'lucide-react';

type Props = { items: Ingredient[]; low: Ingredient[]; expiry: Ingredient[]; due: Purchase[] };

export function StockStats({ items, low, expiry, due }: Props) {
  return (
    <div className="stat-grid">
      <Stat
        icon={Package}
        title="Giá trị tồn kho"
        value={money(items.reduce((s, i) => s + i.value, 0))}
        sub={items.filter((i) => i.active).length + ' nguyên liệu'}
      />
      <Stat
        icon={AlertTriangle}
        tone="amber"
        title="Cần nhập thêm"
        value={low.length}
        sub="Theo mức dùng 7 ngày"
      />
      <Stat
        icon={CalendarClock}
        tone="red"
        title="Cần kiểm tra hạn"
        value={expiry.length}
        sub="Còn tối đa 3 ngày hoặc đã quá hạn"
      />
      <Stat
        icon={Wallet}
        tone="blue"
        title="Công nợ nhà cung cấp"
        value={money(due.reduce((s, p) => s + p.total, 0))}
        sub={due.length + ' phiếu chưa trả'}
      />
    </div>
  );
}
