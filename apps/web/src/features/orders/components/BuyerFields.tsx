import { type Buyer } from '#shared/model';
import { Input, Select } from '@/shared/ui/Fields';

export const emptyBuyer: Buyer = { type: 'personal', name: '', address: '', tax_code: '', email: '' };

export function BuyerFields({ value, onChange }: { value: Buyer; onChange: (a: Buyer) => void }) {
  return (
    <div className="stack">
      <Select
        label="Loại người mua"
        value={value.type || 'personal'}
        onValue={(type) => onChange({ ...value, type: type as Buyer['type'] })}
      >
        <option value="personal">Cá nhân</option>
        <option value="company">Doanh nghiệp</option>
      </Select>
      <Input
        label="Tên người mua hoặc doanh nghiệp"
        value={value.name}
        required
        maxLength={200}
        onValue={(name) => onChange({ ...value, name })}
      />
      <div className="grid2">
        <Input
          label="Mã số thuế"
          required={value.type === 'company'}
          value={value.tax_code}
          maxLength={30}
          onValue={(tax_code) => onChange({ ...value, tax_code })}
        />
        <Input
          type="email"
          label="Email nhận hóa đơn"
          value={value.email}
          maxLength={150}
          onValue={(email) => onChange({ ...value, email })}
        />
      </div>
      <Input
        label="Địa chỉ người mua"
        required={value.type === 'company'}
        value={value.address}
        maxLength={300}
        onValue={(address) => onChange({ ...value, address })}
      />
    </div>
  );
}
