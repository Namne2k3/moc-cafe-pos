import { type Variant } from '#shared/model';
import { Button, IconButton } from '@/shared/ui/Button';
import { Input, NumberField } from '@/shared/ui/Fields';
import { Plus, Trash2 } from 'lucide-react';

type Props = {
  variants: Variant[];
  setV: (value: Variant[]) => void;
  adjustVariant: (index: number, d: Partial<Variant>) => void;
};

export function VariantEditor({ variants, setV, adjustVariant }: Props) {
  return (
    <>
      <div className="row-flex">
        <div>
          <h3>Kích cỡ bổ sung</h3>
          <div className="sub">Cỡ chuẩn dùng 100% công thức.</div>
        </div>
        <Button
          size="sm"
          icon={Plus}
          disabled={variants.length >= 12}
          onClick={() => setV([...variants, { name: '', extra: 8000, factor: 130 }])}
        >
          Thêm cỡ
        </Button>
      </div>
      {variants.map((v, i) => (
        <div className="edit-grid variant" key={i}>
          <Input
            label="Tên cỡ"
            required
            placeholder="L"
            value={v.name}
            onValue={(name) => adjustVariant(i, { name })}
          />
          <NumberField
            label="Phụ thu (₫)"
            value={v.extra}
            onValue={(extra) => adjustVariant(i, { extra })}
          />
          <NumberField
            label="Định mức (%)"
            min={1}
            max={1000}
            value={v.factor}
            onValue={(factor) => adjustVariant(i, { factor })}
          />
          <IconButton
            icon={Trash2}
            label="Xóa cỡ"
            onClick={() => setV(variants.filter((_, idx) => i !== idx))}
          />
        </div>
      ))}
    </>
  );
}
