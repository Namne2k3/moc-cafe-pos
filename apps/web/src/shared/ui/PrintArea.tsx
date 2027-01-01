import { createPortal } from 'react-dom';

export function PrintArea({ children }: { children: React.ReactNode }) {
  return createPortal(<div className="print-only">{children}</div>, document.body);
}
