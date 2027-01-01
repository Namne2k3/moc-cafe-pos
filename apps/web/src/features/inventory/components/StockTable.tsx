import type { Ingredient } from '#shared/model';
import { fullDate, money, num } from '@/shared/lib/format';
import { IconButton } from '@/shared/ui/Button';
import { Chip } from '@/shared/ui/Status';
import { ArrowRight } from 'lucide-react';
import { type Sheet } from '../types/inventory-sheet';

type Props = { tab: string; rows: Ingredient[]; show: (next: Sheet) => void };

export function StockTable({ tab, rows, show }: Props) {
  return (
    <div className="table-wrap">
      <table className="table moc-table">
        <thead>
          <tr>
            <th>Nguyên liệu</th>
            <th>Tồn sổ</th>
            <th>Có thể dùng</th>
            <th>{tab === 'low' ? 'Cần nhập' : 'Hạn gần nhất'}</th>
            <th>Giá trị tồn</th>
            <th>Trạng thái</th>
            <th />
          </tr>
        </thead>
        <tbody>
          {rows.map((i) => (
            <tr key={i.id} className="clickable" onClick={() => show({ kind: 'detail', item: i })}>
              <td>
                <strong>{i.name}</strong>
                <div className="sub">{i.supplier_name || 'Chưa chọn NCC'}</div>
              </td>
              <td>
                {num(i.qty)} {i.unit}
              </td>
              <td>
                {num(i.available)} {i.unit}
              </td>
              <td>
                {tab === 'low' ? (
                  <>
                    <strong>
                      {num(i.recommend)} {i.unit}
                    </strong>
                    {!!i.on_order && (
                      <div className="sub">
                        Phiếu nháp · {num(i.on_order)} {i.unit}
                      </div>
                    )}
                  </>
                ) : i.next_expiry ? (
                  fullDate(i.next_expiry)
                ) : (
                  '—'
                )}
              </td>
              <td>{money(i.value)}</td>
              <td>
                <Chip
                  dot
                  tone={
                    !i.active
                      ? 'gray'
                      : i.expired || !i.available
                        ? 'red'
                        : i.low || i.expiring
                          ? 'amber'
                          : 'green'
                  }
                >
                  {!i.active
                    ? 'Đã ẩn'
                    : i.expired
                      ? 'Có lô quá hạn'
                      : !i.available
                        ? 'Hết hàng'
                        : i.low
                          ? 'Sắp hết'
                          : i.expiring
                            ? 'Gần hết hạn'
                            : 'Đủ hàng'}
                </Chip>
              </td>
              <td>
                <IconButton icon={ArrowRight} label={'Chi tiết ' + i.name} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
