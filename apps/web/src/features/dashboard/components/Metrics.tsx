import { type Report, type Summary } from '#shared/model';
import { money, num } from '@/shared/lib/format';
import { Panel } from '@/shared/ui/Layout';
import { type Tone } from '@/shared/ui/types';
import {
  ArrowDownRight,
  ArrowUpRight,
  ReceiptText,
  ShoppingBag,
  TrendingUp,
  Wallet,
  type LucideIcon,
} from 'lucide-react';
import { useId } from 'react';

function MiniLine({ values, color }: { values: number[]; color: string }) {
  const id = useId();
  const max = Math.max(...values),
    min = Math.min(...values);
  const pts = values.map((n, i) => [
    (i * 96) / (values.length - 1 || 1),
    30 - ((n - min) * 25) / (max - min || 1),
  ]);
  let d = 'M' + pts[0].join(',');
  for (let i = 1; i < pts.length; i++) {
    const x = (pts[i][0] + pts[i - 1][0]) / 2;
    d += ' C' + [x, pts[i - 1][1], x, pts[i][1], ...pts[i]].join(',');
  }
  return (
    <svg className="spark" viewBox="0 0 96 36" preserveAspectRatio="none" aria-hidden>
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity=".2" />
          <stop offset="100%" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      <path fill={'url(#' + id + ')'} d={d + ' L96,36 L0,36 Z'} />
      <path
        d={d}
        fill="none"
        stroke={color}
        strokeWidth="1.9"
        strokeLinecap="round"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}

const indicators: [
  keyof Pick<Summary, 'net' | 'orders' | 'avg' | 'profit'>,
  string,
  LucideIcon,
  Tone,
  string,
][] = [
  ['net', 'Doanh thu thuần', Wallet, 'green', '#209466'],
  ['orders', 'Đơn đã thu', ReceiptText, 'blue', '#5387d9'],
  ['avg', 'Trung bình đơn', ShoppingBag, 'amber', '#df9942'],
  ['profit', 'Lợi nhuận ước tính', TrendingUp, 'violet', '#9172cf'],
];

export function Metrics({ r }: { r: Report }) {
  return (
    <div className="stat-grid metrics">
      {indicators.map(([key, label, Icon, tone, color]) => {
        const value = r.current[key],
          base = r.previous[key],
          delta = base ? ((value - base) / Math.abs(base)) * 100 : 0;
        const values = r.series.map((s) => (key === 'avg' ? (s.orders ? s.net / s.orders : 0) : s[key]));
        return (
          <Panel key={key} className="metric">
            <div className="metric-title">
              <span className={'glyph tone-' + tone}>
                <Icon size={19} />
              </span>
              {label}
            </div>
            <div className="metric-number">{key === 'orders' ? num(value) : money(value)}</div>
            <div
              className="metric-bottom"
              title={'Kỳ trước · ' + (key === 'orders' ? num(base) : money(base))}
            >
              {base ? (
                <span className={'delta ' + (delta < 0 ? 'down' : '')}>
                  {delta < 0 ? <ArrowDownRight size={14} /> : <ArrowUpRight size={14} />}
                  {num(+Math.abs(delta).toFixed(1))}%
                </span>
              ) : (
                <span className="muted small-text">Chưa có kỳ trước</span>
              )}
              {!!base && <span className="delta-label">so với kỳ trước</span>}
              <MiniLine values={values} color={color} />
            </div>
          </Panel>
        );
      })}
    </div>
  );
}
