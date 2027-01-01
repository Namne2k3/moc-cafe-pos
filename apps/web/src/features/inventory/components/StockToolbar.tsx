import type { Ingredient } from '#shared/model';
import { download } from '@/shared/lib/files';
import { Button } from '@/shared/ui/Button';
import { ExportBtn } from '@/shared/ui/ExportBtn';
import { SearchBox } from '@/shared/ui/SearchBox';
import { ShoppingCart } from 'lucide-react';
import { type Sheet } from '../types/inventory-sheet';

type Props = {
  tab: string;
  q: string;
  set: (value: string) => void;
  suggestions: Ingredient[];
  show: (next: Sheet) => void;
  rows: Ingredient[];
};

export function StockToolbar({ tab, q, set, suggestions, show, rows }: Props) {
  return (
    <div className="toolbar push mb-3">
      <SearchBox
        placeholder={
          tab === 'suppliers'
            ? 'Tìm nhà cung cấp…'
            : tab === 'receipts'
              ? 'Số phiếu hoặc nhà cung cấp…'
              : 'Tìm nguyên liệu…'
        }
        value={q}
        onValue={set}
      />
      {tab === 'low' ? (
        <Button
          variant="tinted"
          icon={ShoppingCart}
          disabled={!suggestions.length}
          onClick={() => show({ kind: 'purchase', suggest: suggestions })}
        >
          Tạo phiếu đề xuất
        </Button>
      ) : ['stock', 'expiry'].includes(tab) ? (
        <ExportBtn
          onClick={() =>
            download('ton-kho', [
              [
                'Nguyên liệu',
                'Đơn vị',
                'Tồn',
                'Dùng được',
                'Hết hạn',
                'Tồn tối thiểu',
                'Giá trị',
                'Đề xuất nhập',
                'Nhà cung cấp',
              ],
              ...rows.map((i) => [
                i.name,
                i.unit,
                i.qty,
                i.available,
                i.expired,
                i.minimum,
                i.value,
                i.recommend,
                i.supplier_name,
              ]),
            ])
          }
        />
      ) : null}
    </div>
  );
}
