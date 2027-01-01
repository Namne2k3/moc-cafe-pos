import { useCafe } from '@/shared/session/cafe-context';
import { Empty } from '@/shared/ui/Feedback';
import { Modal } from '@/shared/ui/Modal';
import { type Close } from '@/shared/ui/types';
import {
  AlarmClock,
  ArrowRight,
  Bell,
  CheckCircle2,
  ClipboardCheck,
  PackageOpen,
  ReceiptText,
  TriangleAlert,
  Wallet,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';

export function Alerts({ onClose }: Close) {
  const c = useCafe();
  const navigate = useNavigate();
  const items: [number, string, string, typeof Bell][] = [
    [c.request_count, 'yêu cầu hỗ trợ tại bàn', '/ban', Bell],
    [c.pending, 'đơn QR cần duyệt', '/don-hang?status=pending', ReceiptText],
    [c.unmatched, 'giao dịch chưa khớp', '/so-quy?tab=bank', Wallet],
    [c.low, 'nguyên liệu cần nhập', '/kho?tab=low', PackageOpen],
    [c.expiring, 'nguyên liệu gần hoặc quá hạn', '/kho?tab=expiry', AlarmClock],
    [c.due, 'khoản đến hạn thanh toán', '/so-quy?tab=bills', Wallet],
    [c.failed, 'tác vụ cần kiểm tra', '/cai-dat?tab=jobs', TriangleAlert],
    [c.backup_error ? 1 : 0, 'lỗi sao lưu dữ liệu', '/cai-dat', TriangleAlert],
    [c.tasks, 'việc trong ca chưa xong', '/ca', ClipboardCheck],
  ];
  return (
    <Modal title="Thông báo" size="sm" onClose={onClose}>
      <div className="link-list">
        {items
          .filter(([n]) => n > 0)
          .map(([n, label, path, Icon]) => (
            <button
              key={label}
              onClick={() => {
                onClose();
                navigate(path);
              }}
            >
              <Icon size={20} />
              {n} {label}
              <ArrowRight size={16} />
            </button>
          ))}
        {!items.some(([n]) => n > 0) && <Empty icon={CheckCircle2} title="Không còn thông báo" />}
      </div>
    </Modal>
  );
}
