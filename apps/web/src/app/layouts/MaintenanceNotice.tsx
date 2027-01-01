import { Clock3 } from 'lucide-react';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';

export function MaintenanceNotice({ at }: { at: string }) {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 15000);
    return () => window.clearInterval(timer);
  }, []);
  const start = Date.parse(at);
  const minutes = Math.ceil((start - now) / 60000);
  const visible = Number.isFinite(start) && minutes <= 30 && start >= now - 90000;
  const ref = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    const banner = ref.current;
    const workspace = banner?.parentElement;
    if (!visible || !banner || !workspace) return;
    // The notice wraps at different widths. Keep checkout inside the desktop viewport.
    const measure = () =>
      workspace.style.setProperty('--maintenance-height', banner.offsetHeight + 'px');
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(banner);
    return () => {
      observer.disconnect();
      workspace.style.removeProperty('--maintenance-height');
    };
  }, [visible]);
  if (!visible) return null;
  const time = new Date(start).toLocaleTimeString('vi-VN', {
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'Asia/Ho_Chi_Minh',
  });
  return (
    <aside ref={ref} className="maintenance-notice" role="status">
      <Clock3 size={18} aria-hidden />
      <div>
        <strong>
          {minutes > 0
            ? 'Dự kiến bảo trì lúc ' + time + ' · còn ' + minutes + ' phút'
            : 'Đã đến giờ bảo trì dự kiến'}
        </strong>
        <span>
          Hoàn tất đơn đang xử lý và chốt ca khi kết thúc bán hàng. Quán chỉ cập nhật khi không còn ca
          hoặc đơn mở.
        </span>
      </div>
    </aside>
  );
}
