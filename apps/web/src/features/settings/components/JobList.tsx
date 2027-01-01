import { jobs, jobStates, type Job } from '#shared/model';
import { settingsApi } from '@/features/settings/api/settings.api';
import { useJobs } from '@/features/settings/hooks/useSettingsQueries';
import { useAction } from '@/shared/hooks/useAction';
import { stamp } from '@/shared/lib/format';
import { Button } from '@/shared/ui/Button';
import { Empty, Loading } from '@/shared/ui/Feedback';
import { CheckBox } from '@/shared/ui/Fields';
import { Panel } from '@/shared/ui/Layout';
import { Confirm } from '@/shared/ui/Modal';
import { Pager } from '@/shared/ui/Navigation';
import { Chip } from '@/shared/ui/Status';
import { ExternalLink, FileText, RefreshCcw } from 'lucide-react';
import { useState } from 'react';

export function JobList() {
  const [selected, choose] = useState<Job>();
  const [offset, set] = useState(0),
    [errors, filter] = useState(false);
  const { data, error } = useJobs(offset, errors);
  const { busy, run } = useAction();
  async function retry() {
    if (!selected) return;
    if (await run(settingsApi.retry(selected.id), {}, 'Đã xếp lại hàng đợi')) choose(undefined);
  }
  return (
    <Panel
      title="In & hóa đơn"
      extra={
        <CheckBox
          checked={errors}
          onValue={(v) => {
            filter(v);
            set(0);
          }}
        >
          Cần xử lý
        </CheckBox>
      }
    >
      {!data ? (
        <Loading error={error} />
      ) : (
        <>
          {data.length ? (
            <div className="table-wrap">
              <table className="table moc-table">
                <thead>
                  <tr>
                    <th>Đơn</th>
                    <th>Tác vụ</th>
                    <th>Ngày tạo</th>
                    <th>Trạng thái</th>
                    <th>Số lần xử lý</th>
                    <th>Phản hồi</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {data.map((j) => (
                    <tr key={j.id}>
                      <td>#{j.number}</td>
                      <td>{jobs[j.kind]}</td>
                      <td>{stamp(j.created_at)}</td>
                      <td>
                        <Chip
                          tone={
                            j.state === 'done'
                              ? 'green'
                              : j.state === 'failed'
                                ? 'red'
                                : j.state === 'cancelled'
                                  ? 'gray'
                                  : 'amber'
                          }
                        >
                          {jobStates[j.state]}
                        </Chip>
                      </td>
                      <td>{j.tracking_active ? j.checks + ' lần tra cứu' : j.attempts || '—'}</td>
                      <td className="wrap-text">
                        {j.error || j.remote_id || '—'}
                        {j.lookup_url && (
                          <a
                            href={j.lookup_url}
                            target="_blank"
                            className="text-link"
                            rel="noopener noreferrer"
                          >
                            {' '}
                            Tra cứu <ExternalLink size={16} />
                          </a>
                        )}
                      </td>
                      <td>
                        {['failed', 'held'].includes(j.state) && (
                          <Button icon={RefreshCcw} size="sm" busy={busy} onClick={() => choose(j)}>
                            {j.tracking_active ? 'Tra cứu lại' : 'Thử lại'}
                          </Button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <Empty title="Không có tác vụ" icon={FileText} />
          )}
          <Pager count={data.length} limit={100} offset={offset} setOffset={set} />
        </>
      )}
      {selected && (
        <Confirm
          title={jobs[selected.kind] + ' · #' + selected.number}
          action={selected.tracking_active ? 'Tra cứu lại' : 'Xếp lại hàng đợi'}
          busy={busy}
          onClose={() => choose(undefined)}
          accept={retry}
        >
          {selected.tracking_active
            ? 'Hệ thống sẽ kiểm tra lại trạng thái tại nhà cung cấp bằng mã cũ.'
            : selected.kind === 'receipt' || selected.kind === 'kitchen'
              ? 'Kiểm tra máy in và hàng đợi trước khi tiếp tục để tránh in hai lần.'
              : 'Kiểm tra đơn này trên hệ thống hóa đơn của quán. Chỉ gửi lại nếu nhà cung cấp chưa tiếp nhận chứng từ.'}
        </Confirm>
      )}
    </Panel>
  );
}
