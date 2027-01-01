import type { Supplier } from '#shared/model';
import { money } from '@/shared/lib/format';
import { IconButton } from '@/shared/ui/Button';
import { Chip } from '@/shared/ui/Status';
import { Edit3 } from 'lucide-react';
import { type Sheet } from '../types/inventory-sheet';

type Props = { suppliers: Supplier[]; show: (next: Sheet) => void };

export function SuppliersTable({ suppliers, show }: Props) {
  return (
    <div className="table-wrap">
      <table className="table moc-table">
        <thead>
          <tr>
            <th>Nhà cung cấp</th>
            <th>Điện thoại</th>
            <th>Ghi chú</th>
            <th>Công nợ</th>
            <th>Trạng thái</th>
            <th />
          </tr>
        </thead>
        <tbody>
          {suppliers.map((s) => (
            <tr key={s.id} className="clickable" onClick={() => show({ kind: 'supplier', supplier: s })}>
              <td>
                <strong>{s.name}</strong>
              </td>
              <td>{s.phone || '—'}</td>
              <td className="wrap-text">{s.note}</td>
              <td>{money(s.debt)}</td>
              <td>
                <Chip tone={s.active ? 'green' : 'gray'}>{s.active ? 'Đang hợp tác' : 'Tạm dừng'}</Chip>
              </td>
              <td>
                <IconButton icon={Edit3} label="Sửa nhà cung cấp" />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
