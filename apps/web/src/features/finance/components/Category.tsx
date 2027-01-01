import { Input } from '@/shared/ui/Fields';

const categories = [
  'Mặt bằng',
  'Điện nước',
  'Lương nhân viên',
  'Dịch vụ',
  'Vận chuyển',
  'Marketing',
  'Vật tư',
  'Sửa chữa',
  'Khác',
];

export function Category({ value, set }: { value: string; set: (v: string) => void }) {
  return (
    <>
      <Input list="cost-categories" label="Phân loại" required value={value} onValue={set} />
      <datalist id="cost-categories">
        {categories.map((c) => (
          <option key={c}>{c}</option>
        ))}
      </datalist>
    </>
  );
}
