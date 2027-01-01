import { useAudit } from '@/features/settings/hooks/useSettingsQueries';
import { download } from '@/shared/lib/files';
import { stamp } from '@/shared/lib/format';
import { Button } from '@/shared/ui/Button';
import { ExportBtn } from '@/shared/ui/ExportBtn';
import { Empty, Loading } from '@/shared/ui/Feedback';
import { Panel } from '@/shared/ui/Layout';
import { SearchBox } from '@/shared/ui/SearchBox';
import { useState } from 'react';

export function AuditTable() {
  const [q, search] = useState(''),
    [cursor, set] = useState<number[]>([]);
  const { data, error } = useAudit(q, cursor.at(-1));
  return (
    <Panel>
      <div className="toolbar push mb-3">
        <SearchBox
          value={q}
          onValue={(v) => {
            search(v);
            set([]);
          }}
          placeholder="Tìm nhân viên, thao tác hoặc mã…"
        />
        {data && (
          <ExportBtn
            label="Xuất trang này"
            onClick={() =>
              download('nhat-ky', [
                ['Thời gian', 'Nhân viên', 'Hành động', 'Đối tượng', 'Chi tiết'],
                ...data.map((e) => [
                  e.created_at,
                  e.actor_name,
                  e.action,
                  e.entity,
                  JSON.stringify(e.detail),
                ]),
              ])
            }
          />
        )}
      </div>
      {!data ? (
        <Loading error={error} />
      ) : !data.length ? (
        <Empty title="Chưa có hoạt động" />
      ) : (
        <div className="table-wrap">
          <table className="table moc-table">
            <thead>
              <tr>
                <th>Thời gian</th>
                <th>Người thực hiện</th>
                <th>Hành động</th>
                <th>Đối tượng</th>
                <th>Chi tiết</th>
              </tr>
            </thead>
            <tbody>
              {data.map((e) => (
                <tr key={e.id}>
                  <td>{stamp(e.created_at)}</td>
                  <td>{e.actor_name}</td>
                  <td>{e.action}</td>
                  <td className="wrap-text">{e.entity}</td>
                  <td className="wrap-text">
                    {Object.keys(e.detail).length ? (
                      <details>
                        <summary>Xem thêm</summary>
                        <pre>{JSON.stringify(e.detail, null, 2)}</pre>
                      </details>
                    ) : (
                      '—'
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {(cursor.length > 0 || data?.length === 100) && (
        <div className="pager">
          <Button size="sm" disabled={!cursor.length} onClick={() => set(cursor.slice(0, -1))}>
            Mới hơn
          </Button>
          <Button
            size="sm"
            disabled={data?.length !== 100}
            onClick={() => data?.length && set([...cursor, data.at(-1)!.id])}
          >
            Cũ hơn
          </Button>
        </div>
      )}
    </Panel>
  );
}
