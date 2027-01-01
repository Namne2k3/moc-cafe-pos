import type { Report } from '#shared/model';
import {
  planLimits,
  projectMonth,
  reportAssumptions,
  type Assumptions,
  type BusinessPlan,
} from '#shared/plan';
import { plansApi } from '@/features/plans/api/plans.api';
import { useAction } from '@/shared/hooks/useAction';
import { fullDate, num } from '@/shared/lib/format';
import { useCafe } from '@/shared/session/cafe-context';
import { Button } from '@/shared/ui/Button';
import { Banner } from '@/shared/ui/Feedback';
import { Input, NumberField } from '@/shared/ui/Fields';
import { Form } from '@/shared/ui/Form';
import { PageHead, Panel } from '@/shared/ui/Layout';
import { Confirm } from '@/shared/ui/Modal';
import { Chip } from '@/shared/ui/Status';
import { type Close } from '@/shared/ui/types';
import { ArrowLeft, Copy, Plus, Save, Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { emptyDraft, example, labels, type Draft } from '../lib/plan-draft';
import { Projection } from './Projection';
import { SavedPlans } from './SavedPlans';

export function Editor({ plans, report, onClose }: { plans: BusinessPlan[]; report: Report } & Close) {
  const demo = useCafe().session.mode === 'demo';
  const [draft, setDraft] = useState<Draft>(
    () => plans[0] || (demo ? { name: 'Mặt bằng minh họa', inputs: example } : emptyDraft),
  );
  const [dirty, mark] = useState(false);
  const [remove, askRemove] = useState(false);
  const [discard, askDiscard] = useState<null | (() => void)>(null);
  const { run, busy } = useAction();
  const close = () => askDiscard(null);
  const a = draft.inputs;
  const result = projectMonth(a);
  const basis = reportAssumptions(report);
  const saved = plans.find((p) => p.id === draft.id);
  const stale = !!draft.id && saved?.version !== draft.version;
  useEffect(() => {
    if (!dirty) return;
    const confirm = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = true;
    };
    addEventListener('beforeunload', confirm);
    return () => removeEventListener('beforeunload', confirm);
  }, [dirty]);
  function guard(fn: () => void) {
    if (dirty) askDiscard(() => fn);
    else fn();
  }
  function load(p: Draft) {
    setDraft(p);
    mark(false);
    window.scrollTo(0, 0);
  }
  function update(values: Partial<Assumptions>) {
    mark(true);
    setDraft({ ...draft, inputs: { ...a, ...values } });
  }
  function number(key: keyof Assumptions) {
    const unit = key === 'days' || key === 'orders_per_day' ? '' : ' (₫)';
    return (
      <NumberField
        key={key}
        label={labels[key] + unit}
        value={a[key]}
        min={key === 'days' || key === 'average_bill' ? 1 : 0}
        max={planLimits[key]}
        onFocus={(e) => e.target.select()}
        onValue={(value) => update({ [key]: value })}
      />
    );
  }
  async function save() {
    if (!result || stale || !draft.name.trim() || busy) return;
    const saved = await run(plansApi.save, draft, 'Đã lưu phương án');
    if (saved) {
      setDraft(saved);
      mark(false);
    }
  }
  async function destroy() {
    if (!draft.id || draft.version == null) return;
    if (await run(plansApi.remove(draft.id), { version: draft.version }, 'Đã xóa phương án')) {
      askRemove(false);
      load(plans.find((p) => p.id !== draft.id) || emptyDraft);
    }
  }

  return (
    <>
      <PageHead
        title="Tính hòa vốn"
        sub="Thử phương án cho một tháng. Các số này tách riêng khỏi sổ quỹ và doanh thu."
      >
        <Button icon={ArrowLeft} onClick={() => guard(onClose)}>
          Báo cáo
        </Button>
        <Button icon={Plus} onClick={() => guard(() => load(emptyDraft))}>
          Phương án mới
        </Button>
      </PageHead>
      <div className="plan-grid">
        <div className="stack">
          <Panel
            title="Giả định kinh doanh"
            extra={
              <Chip tone={dirty ? 'amber' : draft.id ? 'green' : 'gray'}>
                {dirty ? 'Chưa lưu' : draft.id ? 'Đã lưu' : demo ? 'Minh họa' : 'Bản nháp'}
              </Chip>
            }
          >
            <Form submit={save}>
              <Input
                label="Tên phương án"
                value={draft.name}
                required
                maxLength={100}
                placeholder="Ví dụ, quán 30 chỗ trên đường A"
                onValue={(name) => {
                  mark(true);
                  setDraft({ ...draft, name });
                }}
              />
              {stale && (
                <Banner tone="red">
                  Bản này đã thay đổi ở máy khác. Mở lại phương án bên dưới hoặc tạo bản sao để giữ số
                  vừa nhập.
                </Banner>
              )}
              <div className="plan-section">
                <h3>Bán hàng</h3>
                {basis && (
                  <div className="plan-basis">
                    <span>
                      Kỳ {fullDate(report.start)} – {fullDate(report.end)} có{' '}
                      {num(report.current.orders)} đơn đã thu trong {basis.activeDays} ngày có đơn. Dùng
                      dữ liệu kỳ này để điền số đơn mỗi ngày, thu thuần và giá vốn mỗi đơn.
                    </span>
                    <Button
                      variant="tinted"
                      size="sm"
                      onClick={() =>
                        update({
                          orders_per_day: basis.orders_per_day,
                          average_bill: basis.average_bill,
                          average_cost: basis.average_cost,
                        })
                      }
                    >
                      Lấy số từ báo cáo
                    </Button>
                  </div>
                )}
                <div className="grid2">
                  {number('days')}
                  {number('orders_per_day')}
                  {number('average_bill')}
                  {number('average_cost')}
                </div>
                {number('other_per_order')}
                <p className="sub">
                  Ví dụ, phí giao hàng quán chịu, bao bì hoặc phí thanh toán chưa tính vào giá vốn.
                </p>
              </div>
              <div className="plan-section">
                <h3>Chi phí tháng và vốn đầu tư</h3>
                <div className="grid2">
                  {number('rent')}
                  {number('wages')}
                  {number('other_fixed')}
                  {number('investment')}
                </div>
                <p className="sub">
                  Vốn ban đầu dùng để tính thời gian thu hồi, không trừ lại mỗi tháng.
                </p>
              </div>
              <div className="toolbar push">
                <div className="actions">
                  {draft.id && (
                    <Button
                      icon={Trash2}
                      variant="danger-soft"
                      disabled={busy || stale}
                      onClick={() => askRemove(true)}
                    >
                      Xóa
                    </Button>
                  )}
                  {draft.id && (
                    <Button
                      icon={Copy}
                      disabled={busy}
                      onClick={() => {
                        setDraft({ name: draft.name.slice(0, 87) + ' · Bản sao', inputs: { ...a } });
                        mark(true);
                      }}
                    >
                      Tạo bản sao
                    </Button>
                  )}
                </div>
                <Button
                  variant="green"
                  type="submit"
                  icon={Save}
                  busy={busy}
                  disabled={!draft.name.trim() || !result || stale || (!dirty && !!draft.id)}
                >
                  {draft.id ? 'Lưu thay đổi' : 'Lưu phương án'}
                </Button>
              </div>
            </Form>
          </Panel>
        </div>
        <Projection result={result} a={a} />
      </div>
      {!!plans.length && <SavedPlans plans={plans} guard={guard} load={load} />}
      {remove && (
        <Confirm
          title="Xóa phương án?"
          onClose={() => askRemove(false)}
          busy={busy}
          accept={destroy}
          action="Xóa phương án"
          danger
        >
          Xóa “{draft.name}” khỏi danh sách so sánh. Sổ quỹ và dữ liệu bán hàng được giữ nguyên.
        </Confirm>
      )}
      {discard && (
        <Confirm
          title="Bỏ thay đổi chưa lưu?"
          onClose={close}
          action="Bỏ thay đổi"
          accept={() => {
            close();
            discard();
          }}
          danger
        >
          Các con số vừa sửa sẽ không được lưu.
        </Confirm>
      )}
    </>
  );
}
