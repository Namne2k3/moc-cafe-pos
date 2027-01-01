import { messageFor } from '@/shared/api/error';
import { AlertCircle, Inbox, Info, LoaderCircle, type LucideIcon } from 'lucide-react';
import { type ReactNode } from 'react';
import { Button } from './Button';
import { type Children, type Tone } from './types';

export function Empty({
  title = 'Chưa có dữ liệu',
  sub,
  icon: Icon = Inbox,
  children,
}: { title?: string; sub?: ReactNode; icon?: LucideIcon } & Children) {
  return (
    <div className="empty-state">
      <span className="empty-icon">
        <Icon size={26} />
      </span>
      <h3>{title}</h3>
      {sub && <div className="muted">{sub}</div>}
      {children}
    </div>
  );
}

export function Loading({ error, short = false }: { error?: unknown; short?: boolean }) {
  if (error)
    return (
      <Empty icon={AlertCircle} title="Chưa tải được dữ liệu" sub={messageFor(error)}>
        <Button onClick={() => location.reload()}>Tải lại</Button>
      </Empty>
    );
  return (
    <div className={short ? 'wait short' : 'wait'} role="status">
      <LoaderCircle className="spin" size={24} />
      <span>Đang tải…</span>
    </div>
  );
}

export function Banner({ children, tone = 'amber' }: { tone?: Tone } & Children) {
  return (
    <div className={'notice tone-' + tone}>
      <Info size={18} />
      <div>{children}</div>
    </div>
  );
}
