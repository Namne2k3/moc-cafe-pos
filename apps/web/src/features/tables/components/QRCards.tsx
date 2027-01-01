import { type Table } from '#shared/model';
import { tablesApi } from '@/features/tables/api/tables.api';
import { useAction } from '@/shared/hooks/useAction';
import { printPage } from '@/shared/lib/files';
import { notify } from '@/shared/lib/notify';
import { useCafe } from '@/shared/session/cafe-context';
import { Button } from '@/shared/ui/Button';
import { Banner } from '@/shared/ui/Feedback';
import { Confirm, Modal } from '@/shared/ui/Modal';
import { PrintArea } from '@/shared/ui/PrintArea';
import { type Close } from '@/shared/ui/types';
import { Copy, ExternalLink, Printer, RefreshCw } from 'lucide-react';
import { useState } from 'react';
import { TableCode } from './TableCode';

export function QRCards({ tables, onClose }: { tables: Table[] } & Close) {
  const c = useCafe();
  const [rotate, set] = useState(false);
  const { run, busy } = useAction();
  const single = tables.length === 1 ? tables[0] : null;
  const link = c.session.public_url + '/goi-mon/' + single?.token;
  const url = new URL(c.session.public_url);
  const loopback = ['127.0.0.1', 'localhost', '[::1]'].includes(url.hostname);
  const print = (
    <div className="code-grid">
      {tables.map((t) => (
        <TableCode table={t} key={t.id} />
      ))}
    </div>
  );
  return (
    <Modal
      title={single ? 'QR · ' + single.name : 'Mã gọi món tại bàn'}
      onClose={onClose}
      size={single ? 'sm' : 'lg'}
      footer={
        <>
          {single && c.manage && (
            <Button variant="ghost" icon={RefreshCw} onClick={() => set(true)}>
              Đổi mã
            </Button>
          )}
          <Button icon={Printer} variant="green" onClick={printPage}>
            In mã QR
          </Button>
        </>
      }
    >
      <div className="stack">
        {loopback && (
          <Banner>
            Địa chỉ hiện chỉ mở trên máy này. Đặt PUBLIC_URL thành địa chỉ mà điện thoại truy cập được
            trước khi in mã cho khách.
          </Banner>
        )}
        {print}
        {single && (
          <div className="actions">
            <a className="btn b-plain" target="_blank" rel="noreferrer" href={link}>
              Mở thực đơn <ExternalLink size={16} />
            </a>
            <Button
              icon={Copy}
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(link);
                  notify('Đã sao chép liên kết');
                } catch {
                  window.prompt('Sao chép đường dẫn', link);
                }
              }}
            >
              Sao chép
            </Button>
          </div>
        )}
      </div>
      <PrintArea>{print}</PrintArea>
      {rotate && single && (
        <Confirm
          title="Đổi mã QR?"
          onClose={() => set(false)}
          danger
          busy={busy}
          action="Đổi mã"
          accept={async () => {
            if (await run(tablesApi.rotate(single.id), {}, 'Đã đổi mã QR')) set(false);
          }}
        >
          Mã đã in sẽ hết hiệu lực. Bạn cần in lại mã mới của {single.name}.
        </Confirm>
      )}
    </Modal>
  );
}
