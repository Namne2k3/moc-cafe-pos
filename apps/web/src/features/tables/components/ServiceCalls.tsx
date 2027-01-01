import { serviceKinds } from '#shared/model';
import { tablesApi } from '@/features/tables/api/tables.api';
import { useAction } from '@/shared/hooks/useAction';
import { time } from '@/shared/lib/format';
import { useCafe } from '@/shared/session/cafe-context';
import { Button } from '@/shared/ui/Button';
import { Panel } from '@/shared/ui/Layout';
import { Chip } from '@/shared/ui/Status';
import { BellRing, Check } from 'lucide-react';

export function ServiceCalls({ open }: { open: (id: string) => void }) {
  const { requests } = useCafe();
  const { run, busy } = useAction();
  if (!requests.length) return null;
  return (
    <Panel
      title={
        <>
          <BellRing size={19} /> Khách cần hỗ trợ <Chip tone="amber">{requests.length}</Chip>
        </>
      }
      sub="Đánh dấu đã hỗ trợ chỉ đóng yêu cầu. Thu tiền trong chi tiết đơn hàng."
    >
      <div className="stack tight">
        {requests.map((request) => (
          <div key={request.id} className="toolbar push service-call">
            <div>
              <strong>
                {request.table_name} · {serviceKinds[request.kind]}
              </strong>
              <div className="sub">
                Đơn #{request.number} · {time(request.created_at)}
              </div>
            </div>
            <div className="actions">
              <Button size="sm" onClick={() => open(request.order_id)}>
                Xem đơn
              </Button>
              <Button
                size="sm"
                variant="tinted"
                icon={Check}
                busy={busy}
                onClick={() => void run(tablesApi.resolve(request.id), {}, 'Đã đóng yêu cầu hỗ trợ')}
              >
                Đã hỗ trợ
              </Button>
            </div>
          </div>
        ))}
      </div>
    </Panel>
  );
}
