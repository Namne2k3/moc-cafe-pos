import { type FormHTMLAttributes } from 'react';
import { Button } from './Button';
import { type Close } from './types';

export function Form({
  submit,
  children,
  className = '',
  ...props
}: Omit<FormHTMLAttributes<HTMLFormElement>, 'onSubmit'> & { submit: () => void }) {
  return (
    <form
      {...props}
      className={'form-stack ' + className}
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
    >
      {children}
    </form>
  );
}

export function FormActions({
  onClose,
  busy,
  label = 'Lưu thay đổi',
  disabled,
  danger = false,
}: Close & { busy?: boolean; label?: string; disabled?: boolean; danger?: boolean }) {
  return (
    <div className="form-actions">
      <Button onClick={onClose}>Hủy</Button>
      <Button type="submit" busy={busy} disabled={disabled} variant={danger ? 'danger' : 'green'}>
        {label}
      </Button>
    </div>
  );
}
