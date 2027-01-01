import { dateVN } from '#shared/domain';
import type { Promotion } from '#shared/model';
import { fullDate, money } from '@/shared/lib/format';
import { IconButton } from '@/shared/ui/Button';
import { Panel, SummaryRow } from '@/shared/ui/Layout';
import { Chip } from '@/shared/ui/Status';
import { Edit3, Gift } from 'lucide-react';

type Props = {
  offers: Promotion[];
  manage: boolean;
  setPromo: (value: Promotion | null | undefined) => void;
};

export function PromotionCards({ offers, manage, setPromo }: Props) {
  return (
    <div className="cards-grid">
      {offers.map((p) => {
        const valid =
          p.active && p.starts_on <= dateVN() && p.ends_on >= dateVN() && (!p.quota || p.quota > p.uses);
        return (
          <Panel
            key={p.id}
            title={
              <>
                <Gift size={19} />
                {p.code}
              </>
            }
            extra={
              manage && <IconButton label={'Sửa ' + p.code} icon={Edit3} onClick={() => setPromo(p)} />
            }
          >
            <div className="stack tight">
              <div className="row-flex">
                <h2>Giảm {p.kind === 'percent' ? p.value + '%' : money(p.value)}</h2>
                <Chip tone={valid ? 'green' : 'gray'}>{valid ? 'Đang áp dụng' : 'Không áp dụng'}</Chip>
              </div>
              <SummaryRow label="Đơn tối thiểu">{money(p.min_total)}</SummaryRow>
              <SummaryRow label="Số lượt dùng">
                {p.uses} / {p.quota || '∞'}
              </SummaryRow>
              <div className="sub">
                {fullDate(p.starts_on)} – {fullDate(p.ends_on)}
              </div>
            </div>
          </Panel>
        );
      })}
    </div>
  );
}
