import { type LucideIcon } from 'lucide-react';
import { type CSSProperties, type ReactNode } from 'react';
import { type Children, type Tone } from './types';

export function PageHead({ title, sub, children }: { title: ReactNode; sub?: ReactNode } & Children) {
  return (
    <div className="screen-head">
      <div>
        <h1>{title}</h1>
        {sub && <div className="sub">{sub}</div>}
      </div>
      {children && <div className="actions">{children}</div>}
    </div>
  );
}

export function Panel({
  title,
  sub,
  extra,
  children,
  className = '',
  style,
}: {
  title?: ReactNode;
  sub?: ReactNode;
  extra?: ReactNode;
  className?: string;
  style?: CSSProperties;
} & Children) {
  return (
    <section style={style} className={'card panel ' + className}>
      {(title || extra) && (
        <div className="panel-head">
          <div>
            <h2>{title}</h2>
            {sub && <div className="sub">{sub}</div>}
          </div>
          {extra}
        </div>
      )}
      {children}
    </section>
  );
}

export function Stat({
  title,
  value,
  sub,
  icon: Icon,
  tone = 'green',
}: {
  title: string;
  value: ReactNode;
  sub?: ReactNode;
  icon?: LucideIcon;
  tone?: Tone;
}) {
  return (
    <Panel className="small-stat">
      <div className="hstack gap-2">
        {Icon && (
          <span className={'glyph tone-' + tone}>
            <Icon size={18} />
          </span>
        )}
        <span className="muted">{title}</span>
      </div>
      <strong>{value}</strong>
      {sub && <div className="sub">{sub}</div>}
    </Panel>
  );
}

export function SummaryRow({
  label,
  children,
  strong = false,
}: { label: ReactNode; strong?: boolean } & Children) {
  return (
    <div className={'summary-row' + (strong ? ' strong' : '')}>
      <span>{label}</span>
      <div>{children}</div>
    </div>
  );
}
