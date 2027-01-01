import { Eye, EyeOff } from 'lucide-react';
import { useState } from 'react';
import { IconButton } from './Button';
import { Input } from './Fields';

export function PasswordField({
  value,
  onChange,
  label,
  autoComplete = 'new-password',
}: {
  value: string;
  onChange: (s: string) => void;
  label: string;
  autoComplete?: string;
}) {
  const [show, set] = useState(false);
  return (
    <div className="password-field">
      <Input
        label={label}
        value={value}
        required
        onValue={onChange}
        type={show ? 'text' : 'password'}
        maxLength={128}
        minLength={autoComplete === 'new-password' ? 10 : 1}
        placeholder={autoComplete === 'new-password' ? 'Tối thiểu 10 ký tự' : 'Nhập mật khẩu'}
        autoComplete={autoComplete}
      />
      <IconButton
        label={show ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
        icon={show ? EyeOff : Eye}
        onClick={() => set(!show)}
      />
    </div>
  );
}
