import { dateVN } from '#shared/domain';
import { type Report } from '#shared/model';
import { compact, fullDate, money, shortDate } from '@/shared/lib/format';
import { Panel } from '@/shared/ui/Layout';
import { ChartColumn, LineChart } from 'lucide-react';
import { useId, useState } from 'react';
import {
  Area,
  Bar,
  CartesianGrid,
  ComposedChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

const labelFor = (s: string) => (s.includes(':') ? s.slice(0, 2) + 'h' : shortDate(s));

function ChartTip({
  active,
  payload,
  label,
}: {
  active?: boolean;
  payload?: readonly { value?: unknown; color?: string; name?: string | number }[];
  label?: string | number;
}) {
  if (!active || !payload?.length || !label) return null;
  return (
    <div className="chart-tip">
      <strong>{String(label).includes(':') ? label : fullDate(String(label))}</strong>
      {payload.map((v) => (
        <div key={v.name}>
          <i style={{ background: v.color }} />
          {v.name}
          <b>{money(Number(v.value))}</b>
        </div>
      ))}
    </div>
  );
}

export function SalesChart({ r }: { r: Report }) {
  const [type, set] = useState<'area' | 'bar'>('area');
  const one = r.series[0]?.bucket.includes(':');
  const id = useId();
  const points =
    one && r.start === dateVN()
      ? r.series.map((s, i) =>
          i > new Date(Date.now() + 7 * 3600000).getUTCHours() ? { ...s, net: null } : s,
        )
      : r.series;
  const label = one ? 'Theo giờ' : 'Theo ngày';
  return (
    <Panel
      className="sales-chart"
      title="Biểu đồ doanh thu"
      extra={
        <div className="type-control">
          <button
            data-on={type === 'area'}
            title="Biểu đồ đường"
            aria-label="Biểu đồ đường"
            onClick={() => set('area')}
          >
            <LineChart size={17} />
          </button>
          <button
            data-on={type === 'bar'}
            title="Biểu đồ cột"
            aria-label="Biểu đồ cột"
            onClick={() => set('bar')}
          >
            <ChartColumn size={17} />
          </button>
        </div>
      }
    >
      <div className="chart-legend">
        <span>
          <i />
          Kỳ này
        </span>
        <span>
          <i />
          Kỳ trước
        </span>
        <small>{label} · VNĐ</small>
      </div>
      <div
        className="chart-viz"
        role="img"
        aria-label={'Doanh thu ' + label.toLowerCase() + ', tổng ' + money(r.current.net)}
      >
        <ResponsiveContainer width="100%" height="100%" minWidth={0}>
          <ComposedChart data={points} margin={{ left: 0, right: 14, bottom: 0, top: 10 }}>
            <defs>
              <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#24865e" stopOpacity={0.24} />
                <stop offset="100%" stopColor="#3ba075" stopOpacity={0.015} />
              </linearGradient>
            </defs>
            <CartesianGrid vertical={false} stroke="#e5ebe6" strokeDasharray="4 4" />
            <XAxis
              dataKey="bucket"
              tickFormatter={labelFor}
              tickLine={false}
              axisLine={false}
              minTickGap={22}
              tickMargin={12}
              height={33}
              tick={{ fontSize: 11.5, fill: '#7b8680' }}
            />
            <YAxis
              tickFormatter={compact}
              width={48}
              axisLine={false}
              tickLine={false}
              tickMargin={10}
              tickCount={5}
              tick={{ fontSize: 11.5, fill: '#7b8680' }}
              domain={[(v: number) => Math.min(v, 0), 'auto']}
            />
            <Tooltip
              content={<ChartTip />}
              cursor={
                type === 'area' ? { stroke: '#6d9c85', strokeDasharray: '4 4' } : { fill: '#f2f6f2' }
              }
            />
            {type === 'area' ? (
              <>
                <Area
                  type="monotone"
                  dataKey="comparison"
                  name="Kỳ trước"
                  stroke="#dfa968"
                  strokeWidth={2.1}
                  fill="none"
                  strokeDasharray="5 5"
                  dot={false}
                  isAnimationActive={false}
                />
                <Area
                  type="monotone"
                  dataKey="net"
                  name="Kỳ này"
                  stroke="#24855f"
                  strokeWidth={2.8}
                  fill={'url(#' + id + ')'}
                  dot={points.length <= 10 ? { r: 3.5, strokeWidth: 2, fill: '#fff' } : false}
                  activeDot={{ r: 5 }}
                  isAnimationActive={false}
                />
              </>
            ) : (
              <>
                <Bar
                  dataKey="net"
                  name="Kỳ này"
                  fill="#24855f"
                  radius={[5, 5, 0, 0]}
                  maxBarSize={28}
                  isAnimationActive={false}
                />
                <Bar
                  dataKey="comparison"
                  name="Kỳ trước"
                  fill="#e3b77e"
                  radius={[5, 5, 0, 0]}
                  maxBarSize={28}
                  isAnimationActive={false}
                />
              </>
            )}
          </ComposedChart>
        </ResponsiveContainer>
      </div>
    </Panel>
  );
}
