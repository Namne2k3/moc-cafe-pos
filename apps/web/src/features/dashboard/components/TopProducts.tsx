import { type Report } from '#shared/model';
import { download } from '@/shared/lib/files';
import { money, num } from '@/shared/lib/format';
import { ExportBtn } from '@/shared/ui/ExportBtn';
import { Empty } from '@/shared/ui/Feedback';
import { Panel } from '@/shared/ui/Layout';
import { Modal } from '@/shared/ui/Modal';
import { Photo } from '@/shared/ui/Photo';
import { ChevronRight, Coffee } from 'lucide-react';
import { useState } from 'react';

export function TopProducts({ r }: { r: Report }) {
  const [open, set] = useState(false);
  const list = (limit: number) => (
    <div className="top-products">
      {r.top.slice(0, limit).map((p) => (
        <div key={p.name} className="popular-item">
          <Photo src={p.photo} size={45} />
          <div className="grow">
            <strong className="truncate">{p.name}</strong>
            <small>{num(p.qty)} phần</small>
          </div>
          <b className="num">{money(p.amount)}</b>
        </div>
      ))}
    </div>
  );
  return (
    <Panel
      className="best-panel"
      title="Món bán chạy"
      extra={
        r.top.length ? (
          <button className="text-link" onClick={() => set(true)}>
            Xem tất cả <ChevronRight size={15} />
          </button>
        ) : null
      }
    >
      {!r.top.length ? <Empty icon={Coffee} title="Chưa có món đã bán" /> : list(5)}
      {open && (
        <Modal
          title="Món bán chạy"
          sub="Số phần và giá trị theo giá bán trước giảm, tính cả đơn đã hoàn."
          onClose={() => set(false)}
          footer={
            <ExportBtn
              onClick={() =>
                download('mon-ban-chay', [
                  ['Tên món', 'Số lượng', 'Giá trị trước giảm'],
                  ...r.top.map((p) => [p.name, p.qty, p.amount]),
                ])
              }
            />
          }
        >
          {list(r.top.length)}
        </Modal>
      )}
    </Panel>
  );
}
