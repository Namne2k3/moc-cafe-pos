import { methods, services, type Report } from '#shared/model';
import { fullDate, money, num } from '@/shared/lib/format';
import { Empty } from '@/shared/ui/Feedback';
import { Panel, SummaryRow } from '@/shared/ui/Layout';
import { Tabs } from '@/shared/ui/Navigation';
import { useState } from 'react';

export function ReportDetails({ r }: { r: Report }) {
  const [tab, setTab] = useState('daily');
  const m = r.current;
  return (
    <>
      <div className="grid3 report-cards">
        <Panel title="Kết quả trong kỳ">
          <div className="stack tight">
            {(
              [
                ['Bán trước giảm', m.gross],
                ['Giảm giá & điểm đổi', -m.discounts],
                ['Tiền hoàn', -m.refunds],
                ['Giá vốn thuần', -m.cogs],
                ['Hao hụt & hủy đã pha', -m.loss],
                ['Chi phí đã chi', -m.expenses],
                ['Thu khác', m.income],
              ] as const
            ).map(([k, v]) => (
              <SummaryRow key={k} label={k}>
                {money(v)}
              </SummaryRow>
            ))}
            <SummaryRow strong label="Lãi ước tính">
              {money(m.profit)}
            </SummaryRow>
          </div>
        </Panel>
        <Panel title="Phương thức thanh toán">
          <div className="stack">
            {(['cash', 'transfer', 'card'] as const).map((k) => (
              <div key={k}>
                <SummaryRow label={methods[k]}>{money(m[k])}</SummaryRow>
                <div className="progress">
                  <div
                    className="progress-bar"
                    style={{ width: Math.max(0, Math.min(100, (m[k] / (m.net || 1)) * 100)) + '%' }}
                  />
                </div>
              </div>
            ))}
            <SummaryRow strong label="Thu thuần">
              {money(m.net)}
            </SummaryRow>
            <div className="sub">Gồm {m.refund_count} giao dịch hoàn trong kỳ.</div>
          </div>
        </Panel>
        <Panel title="Kênh bán hàng">
          <div className="stack">
            {r.channels.map((ch) => (
              <SummaryRow key={ch.service} label={services[ch.service] + ' · ' + ch.orders + ' đơn'}>
                {money(ch.amount)}
              </SummaryRow>
            ))}
            <SummaryRow strong label="Tổng đã thu">
              {money(m.sales)}
            </SummaryRow>
            <div className="sub">
              {num(m.units)} phần bán ra · {num(m.customers)} thành viên mua hàng
            </div>
          </div>
        </Panel>
      </div>
      <Panel
        title="Số liệu chi tiết"
        className="details-report"
        extra={
          <Tabs
            items={[
              ['daily', 'Theo ngày'],
              ['staff', 'Người tạo đơn'],
              ['expense', 'Chi phí'],
            ]}
            value={tab}
            onChange={setTab}
          />
        }
      >
        <div className="table-wrap">
          <table className="table moc-table">
            {tab === 'daily' ? (
              <>
                <thead>
                  <tr>
                    {[
                      'Ngày',
                      'Đơn thu',
                      'Đã thu',
                      'Hoàn',
                      'Thuần',
                      'Giá vốn',
                      'Hao hụt',
                      'Chi phí',
                      'Thu khác',
                      'Lãi ước tính',
                    ].map((l) => (
                      <th key={l}>{l}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {r.daily
                    .slice()
                    .reverse()
                    .map((d) => (
                      <tr key={d.day}>
                        <td>{fullDate(d.day)}</td>
                        <td>{num(d.orders)}</td>
                        {[d.sales, d.refunds, d.net, d.cogs, d.loss, d.expenses, d.income, d.profit].map(
                          (v, i) => (
                            <td key={i} className={i === 7 ? 'green-text' : ''}>
                              {money(v)}
                            </td>
                          ),
                        )}
                      </tr>
                    ))}
                </tbody>
              </>
            ) : tab === 'staff' ? (
              <>
                <thead>
                  <tr>
                    <th>Nhân viên</th>
                    <th>Số đơn</th>
                    <th>Đã thu</th>
                  </tr>
                </thead>
                <tbody>
                  {r.staff.map((s, i) => (
                    <tr key={i}>
                      <td>{s.name}</td>
                      <td>{s.count}</td>
                      <td>{money(s.amount)}</td>
                    </tr>
                  ))}
                </tbody>
              </>
            ) : (
              <>
                <thead>
                  <tr>
                    <th>Loại chi</th>
                    <th>Số tiền</th>
                  </tr>
                </thead>
                <tbody>
                  {r.categories.map((s) => (
                    <tr key={s.category}>
                      <td>{s.category}</td>
                      <td>{money(s.amount)}</td>
                    </tr>
                  ))}
                </tbody>
              </>
            )}
          </table>
        </div>
        {((tab === 'staff' && !r.staff.length) || (tab === 'expense' && !r.categories.length)) && (
          <Empty />
        )}
      </Panel>
      <p className="sub">
        Kỳ trước từ {fullDate(r.previous_start)} đến {fullDate(r.previous_end)}. Doanh thu ghi ngày thu,
        tiền hoàn ghi ngày trả. Đơn trung bình tính trên tổng đã thu trước hoàn. Lãi ước tính chưa gồm
        các khoản chưa ghi vào sổ như lương chưa chi, thuế hoặc khấu hao.
      </p>
    </>
  );
}
