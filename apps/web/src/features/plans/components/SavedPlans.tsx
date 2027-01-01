import { projectMonth, type BusinessPlan } from '#shared/plan';
import { money, num } from '@/shared/lib/format';
import { Button } from '@/shared/ui/Button';
import { ExportBtn } from '@/shared/ui/ExportBtn';
import { Panel } from '@/shared/ui/Layout';
import { exportPlans, type Draft } from '../lib/plan-draft';

type Props = { plans: BusinessPlan[]; guard: (fn: () => void) => void; load: (p: Draft) => void };

export function SavedPlans({ plans, guard, load }: Props) {
  return (
    <Panel title="So sánh phương án đã lưu" extra={<ExportBtn onClick={() => exportPlans(plans)} />}>
      <div className="table-wrap">
        <table className="table moc-table">
          <thead>
            <tr>
              <th>Phương án</th>
              <th>Đơn/ngày</th>
              <th>Hòa vốn/ngày</th>
              <th>Chi cố định</th>
              <th>Còn lại/tháng</th>
              <th>Thu hồi vốn</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {plans.map((p) => {
              const v = projectMonth(p.inputs)!;
              return (
                <tr key={p.id}>
                  <td>
                    <strong>{p.name}</strong>
                  </td>
                  <td>{num(p.inputs.orders_per_day)}</td>
                  <td>{v.daily === null ? 'Không đạt' : num(v.daily) + ' đơn'}</td>
                  <td>{money(v.fixed)}</td>
                  <td>{money(v.balance)}</td>
                  <td>{v.months === null ? '—' : num(v.months) + ' tháng'}</td>
                  <td>
                    <Button size="sm" onClick={() => guard(() => load(p))}>
                      Mở
                    </Button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </Panel>
  );
}
