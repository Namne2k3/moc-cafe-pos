import {
  useEffect,
  useState,
  type InputHTMLAttributes,
  type ReactNode,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
} from 'react';
import { type Children } from './types';

type FieldProps = { label?: ReactNode; hint?: ReactNode; className?: string };

export function Field({ label, hint, children, className = '' }: FieldProps & Children) {
  return (
    <label className={'field ' + className}>
      {label && <span className="field-label">{label}</span>}
      {children}
      {hint && <span className="hint">{hint}</span>}
    </label>
  );
}

export function Input({
  label,
  hint,
  className,
  onValue,
  ...props
}: FieldProps &
  Omit<InputHTMLAttributes<HTMLInputElement>, 'onChange'> & { onValue?: (s: string) => void }) {
  return (
    <Field label={label} hint={hint} className={className}>
      <input className="form-control" {...props} onChange={(e) => onValue?.(e.target.value)} />
    </Field>
  );
}

export function Area({
  label,
  hint,
  className,
  onValue,
  ...props
}: FieldProps &
  Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, 'onChange'> & { onValue?: (s: string) => void }) {
  return (
    <Field label={label} hint={hint} className={className}>
      <textarea
        className="form-control"
        rows={2}
        {...props}
        onChange={(e) => onValue?.(e.target.value)}
      />
    </Field>
  );
}

export function NumberField({
  onValue,
  value,
  decimal = false,
  optional = false,
  ...props
}: Omit<Parameters<typeof Input>[0], 'onValue' | 'value'> & {
  value: number | string;
  onValue: (n: number) => void;
  decimal?: boolean;
  optional?: boolean;
}) {
  const [raw, setRaw] = useState(String(value));
  useEffect(() => {
    if (Number(raw) !== Number(value)) setRaw(String(value));
  }, [value, raw]);
  return (
    <Input
      type="number"
      inputMode={decimal ? 'decimal' : 'numeric'}
      required={!optional}
      min={0}
      step={decimal ? '0.001' : '1'}
      {...props}
      value={raw}
      onValue={(v) => {
        setRaw(v);
        onValue(Number(v));
      }}
    />
  );
}

export function Select({
  label,
  hint,
  className,
  onValue,
  children,
  ...props
}: FieldProps &
  Omit<SelectHTMLAttributes<HTMLSelectElement>, 'onChange'> & { onValue: (s: string) => void }) {
  return (
    <Field label={label} hint={hint} className={className}>
      <select className="form-select" {...props} onChange={(e) => onValue(e.target.value)}>
        {children}
      </select>
    </Field>
  );
}

export function CheckBox({
  checked,
  onValue,
  children,
  disabled = false,
}: { checked: boolean; onValue: (v: boolean) => void; disabled?: boolean } & Children) {
  return (
    <label className="moc-check">
      <input
        className="form-check-input"
        type="checkbox"
        checked={checked}
        disabled={disabled}
        onChange={(e) => onValue(e.target.checked)}
      />
      <span>{children}</span>
    </label>
  );
}
