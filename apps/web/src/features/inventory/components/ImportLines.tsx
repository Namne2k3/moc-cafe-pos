import { dateVN } from '#shared/domain';
import type { Inventory, PurchaseLine } from '#shared/model';
import { money, num } from '@/shared/lib/format';
import { Input, NumberField, Select } from '@/shared/ui/Fields';
import { Chip } from '@/shared/ui/Status';
import { type PurchaseFile } from '../lib/purchase-file';

type Props = {
  lines: PurchaseLine[];
  file: PurchaseFile;
  data: Inventory;
  match: (i: number, id: string, factor?: number) => void;
  update: (i: number, patch: Partial<PurchaseLine>) => void;
};

export function ImportLines({ lines, file, data, match, update }: Props) {
  return (
    <>
      {lines.map((line, i) => {
        const row = file.rows[i],
          item = data.ingredients.find((a) => a.id === line.ingredient_id);
        return (
          <div className="purchase-line" key={i}>
            <div className="row-flex">
              <div>
                <strong>
                  {i + 1}. {row.label}
                </strong>
                <div className="sub">
                  {num(row.quantity)} {row.unit} · Thành tiền {money(row.amount)}
                </div>
              </div>
              {item && line.quantity > 0 ? (
                <Chip tone="green">
                  {num(line.quantity)} {item.unit}
                </Chip>
              ) : (
                <Chip tone="amber">Cần ghép</Chip>
              )}
            </div>
            <Select
              label={'Ghép nguyên liệu ' + (i + 1)}
              required
              value={line.ingredient_id}
              onValue={(v) => match(i, v)}
            >
              <option value="">Chọn nguyên liệu</option>
              {data.ingredients
                .filter((a) => a.active)
                .map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name} · {a.unit}
                  </option>
                ))}
            </Select>
            <div className="grid3">
              <NumberField
                decimal
                label={'1 ' + row.unit + ' bằng (' + (item?.unit || 'đơn vị') + ')'}
                min={0.001}
                disabled={!item}
                value={line.source?.factor || 0}
                onValue={(f) => match(i, line.ingredient_id, f)}
              />
              <NumberField
                label="Giá vốn cả lô (₫)"
                value={line.cost}
                onValue={(cost) => update(i, { cost })}
              />
              <Input
                label="Hạn dùng"
                type="date"
                min={dateVN()}
                value={line.expires_on || ''}
                onValue={(d) => update(i, { expires_on: d || null })}
              />
            </div>
          </div>
        );
      })}
    </>
  );
}
