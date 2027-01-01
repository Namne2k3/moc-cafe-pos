import { methods, type Method } from '#shared/model';
import { Select } from '@/shared/ui/Fields';

export function PaymentMethod({
  value,
  set,
  disabled,
}: {
  value: Method;
  set: (v: Method) => void;
  disabled?: boolean;
}) {
  return (
    <Select label="Phương thức" value={value} disabled={disabled} onValue={(v) => set(v as Method)}>
      {Object.entries(methods).map(([k, v]) => (
        <option key={k} value={k}>
          {v}
        </option>
      ))}
    </Select>
  );
}
