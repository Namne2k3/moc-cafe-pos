import { pages } from '@/app/router/navigation';
import { matches } from '@/shared/lib/format';
import { useCafe } from '@/shared/session/cafe-context';
import { Modal } from '@/shared/ui/Modal';
import { SearchBox } from '@/shared/ui/SearchBox';
import { type Close } from '@/shared/ui/types';
import { ArrowRight, ReceiptText } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';

export function Finder({ onClose }: Close) {
  const [q, set] = useState('');
  const { user } = useCafe();
  const navigate = useNavigate();
  const options = pages.filter(
    (p) => (!p.roles || p.roles.includes(user.role)) && matches(q, p.title, p.group),
  );
  return (
    <Modal title="Tìm nhanh" onClose={onClose}>
      <div className="stack">
        <SearchBox autoFocus placeholder="Tên màn hình hoặc mã đơn…" value={q} onValue={set} />
        <div className="link-list">
          {q.trim() && (
            <button
              onClick={() => {
                onClose();
                navigate('/don-hang?q=' + encodeURIComponent(q));
              }}
            >
              <ReceiptText size={19} />
              Tìm đơn “{q}”<ArrowRight size={16} />
            </button>
          )}
          {options.map((p) => (
            <button
              key={p.path}
              onClick={() => {
                onClose();
                navigate(p.path);
              }}
            >
              <p.icon size={19} />
              {p.title}
              <ArrowRight size={16} />
            </button>
          ))}
        </div>
      </div>
    </Modal>
  );
}
