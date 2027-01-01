import { methods, type Payout, type Team } from '#shared/model';
import { download } from '@/shared/lib/files';
import { fullDate, money, stamp, type Range } from '@/shared/lib/format';
import { useCafe } from '@/shared/session/cafe-context';
import { Button, IconButton } from '@/shared/ui/Button';
import { ExportBtn } from '@/shared/ui/ExportBtn';
import { Banner, Empty } from '@/shared/ui/Feedback';
import { Panel } from '@/shared/ui/Layout';
import { Chip } from '@/shared/ui/Status';
import { ReceiptText, Wallet } from 'lucide-react';
import { useState } from 'react';
import { duration, type Settlement } from '../lib/payroll';
import { ConfirmPayout } from './ConfirmPayout';
import { Slip } from './Slip';

export function Payroll({ data, range }: { data: Team; range: Range }) {
  const { owner } = useCafe();
  const [pay, set] = useState<Settlement>();
  const [selected, show] = useState<Payout>();
  const rows = data.staff.map((staff) => {
    const entries = data.attendance.filter((a) => a.staff_id === staff.id && !a.payout_id);
    const done = entries.filter((a) => a.clock_out);
    return {
      staff,
      entries,
      minutes: done.reduce((s, r) => s + r.minutes, 0),
      wages: done.reduce((s, r) => s + r.wages, 0),
    };
  });
  const unpaid = rows.reduce((v, p) => v + p.wages, 0);
  return (
    <>
      <Banner tone="blue">
        Chỉ tạm tính theo giờ của lượt đã chấm ra, có giờ vào trong kỳ và chưa ghi trả. Đối chiếu riêng
        các khoản tạm ứng, làm thêm, thuế và bảo hiểm trước khi chốt.
      </Banner>
      <Panel
        title={'Chưa trả · ' + money(unpaid)}
        extra={
          <ExportBtn
            onClick={() =>
              download('tam-tinh-luong', [
                ['Nhân viên', 'Số lượt đã ra', 'Phút làm', 'Tiền công chưa trả'],
                ...rows.map((p) => [
                  p.staff.name,
                  p.entries.filter((a) => a.clock_out).length,
                  p.minutes,
                  p.wages,
                ]),
              ])
            }
          />
        }
      >
        <div className="table-wrap">
          <table className="table moc-table">
            <thead>
              <tr>
                <th>Nhân viên</th>
                <th>Lượt làm</th>
                <th>Thời lượng</th>
                <th>Tiền công</th>
                {owner && <th />}
              </tr>
            </thead>
            <tbody>
              {rows.map((p) => {
                const open = p.entries.some((a) => !a.clock_out);
                return (
                  <tr key={p.staff.id}>
                    <td>
                      <strong>{p.staff.name}</strong>
                    </td>
                    <td>
                      {p.entries.length - (open ? 1 : 0)}{' '}
                      {open && <Chip tone="amber">Còn lượt chưa ra</Chip>}
                    </td>
                    <td>{duration(p.minutes)}</td>
                    <td>
                      <strong>{money(p.wages)}</strong>
                    </td>
                    {owner && (
                      <td>
                        {p.entries.length > 0 && (
                          <Button
                            size="sm"
                            variant="tinted"
                            icon={Wallet}
                            disabled={open}
                            onClick={() => set(p)}
                          >
                            Ghi trả lương
                          </Button>
                        )}
                      </td>
                    )}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Panel>
      <Panel
        title="Phiếu lương đã chi"
        sub="Theo ngày chi trả trong khoảng đã chọn"
        extra={
          data.payouts.length > 0 && (
            <ExportBtn
              onClick={() =>
                download('phieu-luong', [
                  [
                    'Số phiếu',
                    'Nhân viên',
                    'Từ',
                    'Đến',
                    'Tiền công',
                    'Điều chỉnh',
                    'Thực trả',
                    'Phương thức',
                    'Ngày trả',
                    'Người xác nhận',
                  ],
                  ...data.payouts.map((p) => [
                    p.number,
                    p.staff_name,
                    p.period_start,
                    p.period_end,
                    p.wages,
                    p.adjustment,
                    p.total,
                    methods[p.method],
                    p.paid_at,
                    p.actor,
                  ]),
                ])
              }
            />
          )
        }
      >
        {!data.payouts.length ? (
          <Empty icon={ReceiptText} title="Chưa có phiếu lương trong kỳ" />
        ) : (
          <div className="table-wrap">
            <table className="table moc-table">
              <thead>
                <tr>
                  <th>Phiếu</th>
                  <th>Nhân viên</th>
                  <th>Kỳ công</th>
                  <th>Đã trả</th>
                  <th>Ngày chi</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {data.payouts.map((p) => (
                  <tr key={p.id} className="clickable" onClick={() => show(p)}>
                    <td>#{p.number}</td>
                    <td>{p.staff_name}</td>
                    <td>
                      {fullDate(p.period_start)} – {fullDate(p.period_end)}
                    </td>
                    <td>
                      <strong>{money(p.total)}</strong>
                    </td>
                    <td>{stamp(p.paid_at)}</td>
                    <td>
                      <IconButton label={'Xem phiếu lương ' + p.number} icon={ReceiptText} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>
      {pay && <ConfirmPayout rows={pay} range={range} onClose={() => set(undefined)} />}
      {selected && <Slip row={selected} onClose={() => show(undefined)} />}
    </>
  );
}
