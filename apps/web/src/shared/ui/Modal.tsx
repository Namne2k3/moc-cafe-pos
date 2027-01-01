import { X } from 'lucide-react';
import { useEffect, useId, useRef, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { Button, IconButton } from './Button';
import { type Children, type Close } from './types';

export function Modal({
  title,
  sub,
  onClose,
  children,
  footer,
  size = 'md',
  className = '',
}: Close &
  Children & {
    title: ReactNode;
    sub?: ReactNode;
    size?: 'sm' | 'md' | 'lg' | 'xl';
    footer?: ReactNode;
    className?: string;
  }) {
  const el = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  useEffect(() => {
    const d = el.current!;
    d.showModal();
    return () => d.close();
  }, []);
  return createPortal(
    <dialog
      ref={el}
      aria-labelledby={titleId}
      className={'moc-dialog modal-' + size + ' ' + className}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === el.current && e.clientX > 0) {
          const b = el.current.getBoundingClientRect();
          if (e.clientX < b.x || e.clientX > b.right || e.clientY < b.y || e.clientY > b.bottom)
            onClose();
        }
      }}
    >
      <div className="dialog-frame">
        <div className="dialog-head">
          <div>
            <h2 id={titleId}>{title}</h2>
            {sub && <div className="sub">{sub}</div>}
          </div>
          <IconButton icon={X} label="Đóng" onClick={onClose} />
        </div>
        <div className="dialog-body">{children}</div>
        {footer && <div className="dialog-foot">{footer}</div>}
      </div>
    </dialog>,
    document.body,
  );
}

export function Confirm({
  title,
  children,
  onClose,
  accept,
  busy,
  action = 'Xác nhận',
  danger = false,
}: Close &
  Children & { title: string; accept: () => void; busy?: boolean; action?: string; danger?: boolean }) {
  return (
    <Modal
      size="sm"
      title={title}
      onClose={onClose}
      footer={
        <>
          <Button onClick={onClose}>Quay lại</Button>
          <Button busy={busy} variant={danger ? 'danger' : 'green'} onClick={accept}>
            {action}
          </Button>
        </>
      }
    >
      {children}
    </Modal>
  );
}
