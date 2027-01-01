import { teamApi } from '@/features/team/api/team.api';
import { useAction } from '@/shared/hooks/useAction';
import { money, num, stamp, time } from '@/shared/lib/format';
import { useCafe } from '@/shared/session/cafe-context';
import { Button } from '@/shared/ui/Button';
import { PageHead, Panel, Stat } from '@/shared/ui/Layout';
import { Chip } from '@/shared/ui/Status';
import {
  ArrowRight,
  CheckCircle2,
  Clock3,
  DoorOpen,
  LockKeyhole,
  ReceiptText,
  Wallet,
} from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Checklist } from '../components/Checklist';
import { CloseShift } from '../components/CloseShift';
import { HistoryList } from '../components/HistoryList';
import { ShiftSummary } from '../components/ShiftSummary';

export default function Shifts() {
  const { shift: s, till, openShift, clock_in } = useCafe();
  const { run, busy } = useAction();
  const [closing, close] = useState(false);
  return (
    <>
      <PageHead
        title="Ca làm việc"
        sub={s ? 'Mở lúc ' + time(s.opened_at) + ' · ' + s.opener : 'Chưa có ca bán hàng đang mở'}
      >
        <Button
          icon={Clock3}
          busy={busy}
          onClick={() =>
            void run(teamApi.clock, { action: clock_in ? 'out' : 'in' }, 'Đã ghi nhận chấm công')
          }
        >
          {clock_in ? 'Chấm công ra' : 'Chấm công vào'}
        </Button>
        {till && (
          <Button
            variant="green"
            icon={s ? LockKeyhole : DoorOpen}
            onClick={() => (s ? close(true) : openShift())}
          >
            {s ? 'Chốt ca' : 'Mở ca'}
          </Button>
        )}
      </PageHead>
      {s && till && (
        <div className="stat-grid">
          <Stat
            icon={ReceiptText}
            title="Đơn đã thu"
            value={num(s.tickets)}
            sub={s.open_orders + ' đơn đang mở'}
          />
          <Stat icon={Wallet} tone="blue" title="Tiền mặt dự kiến" value={money(s.expected_cash)} />
          <Stat
            icon={ArrowRight}
            tone="amber"
            title="Chuyển khoản & thẻ"
            value={money(s.transfer + s.card)}
          />
          <Stat
            icon={CheckCircle2}
            tone="violet"
            title="Thực thu trong ca"
            value={money(s.cash + s.card + s.transfer)}
          />
        </div>
      )}
      <div className="grid2 align-start">
        <Checklist />
        <div className="stack">
          {s && till ? (
            <Panel
              title="Đối soát tiền trong ca"
              extra={
                <Link className="text-link" to="/so-quy">
                  Sổ quỹ <ArrowRight size={15} />
                </Link>
              }
            >
              <ShiftSummary s={s} />
            </Panel>
          ) : (
            <Panel title="Trạng thái bán hàng">
              <Chip dot tone={s ? 'green' : 'gray'}>
                {s ? 'Đã mở ca' : 'Chưa mở ca'}
              </Chip>
            </Panel>
          )}
          <Panel
            title="Chấm công của tôi"
            extra={
              <Link className="text-link" to="/nhan-vien">
                Bảng công <ArrowRight size={15} />
              </Link>
            }
          >
            <p className="muted">
              {clock_in ? 'Bạn đã vào làm lúc ' + stamp(clock_in) : 'Bạn chưa chấm công vào.'}
            </p>
          </Panel>
        </div>
      </div>
      {till && <HistoryList />}
      {closing && s && <CloseShift s={s} onClose={() => close(false)} />}
    </>
  );
}
