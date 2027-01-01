import { LoaderCircle, type LucideIcon } from 'lucide-react';
import { type ButtonHTMLAttributes } from 'react';

export type BtnProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'green' | 'plain' | 'light' | 'ghost' | 'danger' | 'tinted' | 'danger-soft' | 'white';
  busy?: boolean;
  icon?: LucideIcon;
  size?: 'sm' | 'md' | 'lg';
  wide?: boolean;
};

export function Button({
  variant = 'plain',
  icon: Icon,
  size = 'md',
  type = 'button',
  children,
  busy = false,
  wide = false,
  disabled,
  className = '',
  ...rest
}: BtnProps) {
  return (
    <button
      {...rest}
      type={type}
      className={[
        'btn',
        'b-' + variant,
        'b-' + size,
        !children ? 'icon-only' : '',
        wide ? 'w-100' : '',
        className,
      ].join(' ')}
      disabled={busy || disabled}
      aria-busy={busy}
    >
      {busy ? (
        <LoaderCircle size={17} className="spin" />
      ) : (
        Icon && <Icon size={size === 'sm' ? 16 : size === 'lg' ? 20 : 18} />
      )}{' '}
      {children}
    </button>
  );
}

export function IconButton({
  label,
  variant = 'ghost',
  ...props
}: Omit<BtnProps, 'children'> & { label: string }) {
  return <Button {...props} variant={variant} title={label} aria-label={label} />;
}
