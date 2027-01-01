import { methods, type Payout } from '#shared/model';
import { printPage } from '@/shared/lib/files';
import { fullDate, money, stamp } from '@/shared/lib/format';
import { useCafe } from '@/shared/session/cafe-context';
import { Button } from '@/shared/ui/Button';
import { SummaryRow } from '@/shared/ui/Layout';
import { Modal } from '@/shared/ui/Modal';
import { PrintArea } from '@/shared/ui/PrintArea';
import { type Close } from '@/shared/ui/types';
import { Printer } from 'lucide-react';
import { duration } from '../lib/payroll';

export function Slip({ row: p, onClose }: { row: Payout } & Close) {
  const { shop } = useCafe();
  const details = (
    <div className="stack">
      <SummaryRow label="Nhân viên">{p.staff_name}</SummaryRow>
      <SummaryRow label="Kỳ công">
        {fullDate(p.period_start)} – {fullDate(p.period_end)}
      </SummaryRow>
      <SummaryRow label={p.shifts + ' lượt làm'}>{duration(p.minutes)}</SummaryRow>
      <SummaryRow label="Công theo giờ">{money(p.wages)}</SummaryRow>
      <SummaryRow label="Điều chỉnh">{money(p.adjustment)}</SummaryRow>
      {p.note && <p className="wrap-text">{p.note}</p>}
      <SummaryRow strong label="Đã trả">
        {money(p.total)}
      </SummaryRow>
      <SummaryRow label={methods[p.method]}>{stamp(p.paid_at)}</SummaryRow>
      <SummaryRow label="Người xác nhận">{p.actor}</SummaryRow>
    </div>
  );
  return (
    <Modal
      title={'Phiếu lương #' + p.number}
      onClose={onClose}
      footer={
        <Button icon={Printer} variant="green" onClick={printPage}>
          In phiếu lương
        </Button>
      }
    >
      {details}
      <PrintArea>
        <div className="paper-slip">
          <h2>{shop.name}</h2>
          <h3>PHIẾU LƯƠNG #{p.number}</h3>
          {details}
        </div>
      </PrintArea>
    </Modal>
  );
}
