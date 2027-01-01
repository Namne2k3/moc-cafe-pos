import { AlertCircle, CheckCircle2, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { IconButton } from './Button';

export function Messages() {
  const [message, set] = useState<{ message: string; kind: string; host: Element } | null>(null);
  useEffect(() => {
    let t: number | undefined;
    const listener = (event: Event) => {
      const detail = (event as CustomEvent).detail;
      window.clearTimeout(t);
      requestAnimationFrame(() => {
        const host = [...document.querySelectorAll('dialog[open]')].at(-1) ?? document.body;
        set({ ...detail, host });
        t = window.setTimeout(() => set(null), detail.kind === 'error' ? 6200 : 3000);
      });
    };
    window.addEventListener('mocMessage', listener);
    return () => {
      window.removeEventListener('mocMessage', listener);
      window.clearTimeout(t);
    };
  }, []);
  if (!message) return null;
  const Icon = message.kind === 'error' ? AlertCircle : CheckCircle2;
  return createPortal(
    <div className={'flash ' + message.kind} role="alert">
      <Icon size={20} />
      <div>{message.message}</div>
      <IconButton label="Đóng thông báo" icon={X} size="sm" onClick={() => set(null)} />
    </div>,
    message.host,
  );
}
