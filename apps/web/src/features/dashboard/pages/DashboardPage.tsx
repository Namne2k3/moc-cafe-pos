import { useReport } from '@/features/dashboard/hooks/useDashboardQueries';
import Planner from '@/features/plans/components/Planner';
import { download } from '@/shared/lib/files';
import { days, fullDate, longDate, type Range } from '@/shared/lib/format';
import { Button } from '@/shared/ui/Button';
import { DateControl } from '@/shared/ui/DateControl';
import { Loading } from '@/shared/ui/Feedback';
import { PageHead } from '@/shared/ui/Layout';
import { Calculator, Download, Plus } from 'lucide-react';
import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Latest } from '../components/Latest';
import { Metrics } from '../components/Metrics';
import { ReportDetails } from '../components/ReportDetails';
import { Restock } from '../components/Restock';
import { SalesChart } from '../components/SalesChart';
import { TopProducts } from '../components/TopProducts';
import { Welcome } from '../components/Welcome';

export default function Dashboard({ full = false }: { full?: boolean }) {
  const [range, setRange] = useState<Range>(() => days(full ? 30 : 7));
  const { data: r, error } = useReport(range);
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  if (full && params.get('view') === 'ke-hoach')
    return r ? <Planner report={r} onClose={() => setParams({})} /> : <Loading error={error} />;
  function exportDaily() {
    if (r)
      download('bao-cao', [
        [
          'Ngày',
          'Đơn đã thu',
          'Tiền đã thu',
          'Hoàn',
          'Doanh thu thuần',
          'Giá vốn',
          'Hao hụt',
          'Chi phí',
          'Thu khác',
          'Lãi ước tính',
        ],
        ...r.daily.map((d) => [
          d.day,
          d.orders,
          d.sales,
          d.refunds,
          d.net,
          d.cogs,
          d.loss,
          d.expenses,
          d.income,
          d.profit,
        ]),
      ]);
  }
  return (
    <>
      <PageHead
        title={full ? 'Báo cáo kinh doanh' : 'Tổng quan'}
        sub={full ? fullDate(range.start) + ' – ' + fullDate(range.end) : longDate()}
      >
        <DateControl value={range} onChange={setRange} />
        {full && (
          <Button icon={Calculator} onClick={() => setParams({ view: 'ke-hoach' })}>
            Tính hòa vốn
          </Button>
        )}
        {full ? (
          <Button variant="green" icon={Download} onClick={exportDaily} disabled={!r}>
            Xuất báo cáo
          </Button>
        ) : (
          <Button variant="green" icon={Plus} onClick={() => navigate('/ban-hang')}>
            Tạo đơn hàng
          </Button>
        )}
      </PageHead>
      {!full && <Welcome />}
      {!r ? (
        <Loading error={error} />
      ) : (
        <>
          <Metrics r={r} />
          <div className="dash-grid">
            <SalesChart r={r} />
            <TopProducts r={r} />
          </div>
          {full ? (
            <ReportDetails r={r} />
          ) : (
            <div className="dash-grid bottom-dashboard">
              <Latest />
              <Restock />
            </div>
          )}
        </>
      )}
    </>
  );
}
