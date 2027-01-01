import { projectMonth, type Assumptions } from '#shared/plan';
import { money, num } from '@/shared/lib/format';
import { Empty } from '@/shared/ui/Feedback';
import { Panel, SummaryRow } from '@/shared/ui/Layout';
import { Calculator, Check } from 'lucide-react';

type Props = { result: ReturnType<typeof projectMonth>; a: Assumptions };

export function Projection({ result, a }: Props) {
  return (
    <div className="stack plan-preview">
      {!result ? (
        <Panel>
          <Empty
            icon={Calculator}
            title="Nhập thu thuần trung bình mỗi đơn"
            sub="Chọn từ 1 đến 31 ngày mở quán và điền các khoản chi phí để xem mức hòa vốn."
          />
        </Panel>
      ) : (
        <>
          <section className="break-even" aria-live="polite">
            <div className="plan-kicker">
              <Calculator size={18} /> Hòa vốn hoạt động
            </div>
            <div className="plan-main">
              {result.daily === null ? 'Không đạt' : num(result.daily) + ' đơn/ngày'}
            </div>
            <span>
              {result.daily === null
                ? 'Mỗi đơn chưa còn dư để bù chi phí cố định. Hãy xem lại giá và giá vốn.'
                : num(result.minimum!) + ' đơn/tháng khi mở ' + a.days + ' ngày'}
            </span>
            {result.daily !== null && result.minimum! > 0 && (
              <>
                <div className="plan-progress">
                  <i style={{ width: Math.min(100, (result.count / result.minimum!) * 100) + '%' }} />
                </div>
                <div>
                  {result.count >= result.minimum! ? (
                    <>
                      <Check size={16} /> Đủ bù chi phí theo giả định
                    </>
                  ) : (
                    'Cần thêm ' + num(result.minimum! - result.count) + ' đơn trong tháng'
                  )}
                </div>
              </>
            )}
          </section>
          <Panel title="Kết quả dự tính">
            <div className="stack tight">
              <SummaryRow label="Còn lại mỗi đơn">{money(result.margin)}</SummaryRow>
              <SummaryRow label={'Thu thuần · ' + num(result.count) + ' đơn'}>
                {money(result.sales)}
              </SummaryRow>
              <SummaryRow label="Tổng chi phí biến đổi">{money(result.variable)}</SummaryRow>
              <SummaryRow label="Tổng chi phí cố định">{money(result.fixed)}</SummaryRow>
              <SummaryRow strong label="Còn lại mỗi tháng">
                <span className={result.balance < 0 ? 'red-text' : 'green-text'}>
                  {money(result.balance)}
                </span>
              </SummaryRow>
              {a.investment > 0 && (
                <SummaryRow label="Thu hồi vốn đơn giản">
                  {result.months === null ? 'Chưa thu hồi được' : num(result.months) + ' tháng'}
                </SummaryRow>
              )}
            </div>
          </Panel>
          <Panel title="Nếu lượng đơn thay đổi" sub="Giữ nguyên giá và chi phí trên mỗi đơn.">
            <div className="stack tight">
              {result.sensitivity.map((s) => (
                <SummaryRow
                  key={s.percent}
                  strong={s.percent === 100}
                  label={
                    (s.percent === 100 ? 'Dự kiến' : s.percent === 80 ? 'Giảm 20%' : 'Tăng 20%') +
                    ' · ' +
                    num(s.volume) +
                    ' đơn'
                  }
                >
                  {money(s.balance)}
                </SummaryRow>
              ))}
            </div>
          </Panel>
        </>
      )}
      <p className="sub">
        Ước tính theo các số bạn nhập. Tự cộng các khoản thuế, lãi vay, chi phí thiết bị và chi phí khác
        nếu có. Mô hình chưa tính biến động theo mùa hoặc thời giá của tiền.
      </p>
    </div>
  );
}
