import { methods } from '#shared/model';
import { download } from '@/shared/lib/files';
import { money, num, stamp } from '@/shared/lib/format';
import { ExportBtn } from '@/shared/ui/ExportBtn';
import { Empty } from '@/shared/ui/Feedback';
import { Panel } from '@/shared/ui/Layout';
import { SearchBox } from '@/shared/ui/SearchBox';
import { Chip } from '@/shared/ui/Status';
import { Wallet } from 'lucide-react';
import type { ledgerRows } from '../lib/cash-flow';

type Props = { q: string; search: (value: string) => void; rows: ReturnType<typeof ledgerRows> };

export function LedgerTable({ q, search, rows }: Props) {
  return (
    <Panel>
      <div className="toolbar push mb-3">
        <SearchBox value={q} onValue={search} placeholder="Mã đơn, nội dung, người lập…" />
        <ExportBtn
          onClick={() =>
            download('so-quy', [
              ['Thời gian', 'Loại', 'Phân loại', 'Nội dung', 'Phương thức', 'Người lập', 'Biến động'],
              ...rows.map((e) => [
                e.time,
                e.name,
                e.category,
                e.note,
                methods[e.method],
                e.actor,
                e.amount,
              ]),
            ])
          }
        />
      </div>
      {!rows.length ? (
        <Empty title="Chưa có giao dịch" icon={Wallet} />
      ) : (
        <div className="table-wrap">
          <table className="table moc-table">
            <thead>
              <tr>
                <th>Thời gian</th>
                <th>Nghiệp vụ</th>
                <th>Nội dung</th>
                <th>Phương thức</th>
                <th>Người lập</th>
                <th className="text-end">Biến động</th>
              </tr>
            </thead>
            <tbody>
              {rows.slice(0, 500).map((e) => (
                <tr key={e.id}>
                  <td>{stamp(e.time)}</td>
                  <td>
                    <Chip tone={e.amount >= 0 ? 'green' : 'amber'}>{e.name}</Chip>
                  </td>
                  <td className="wrap-text">
                    <strong>{e.category}</strong>
                    {e.note && <p className="sub">{e.note}</p>}
                  </td>
                  <td>{methods[e.method]}</td>
                  <td>{e.actor}</td>
                  <td className="text-end">
                    <strong className={e.amount >= 0 ? 'green-text' : 'red-text'}>
                      {e.amount > 0 ? '+' : ''}
                      {money(e.amount)}
                    </strong>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {rows.length > 500 && (
        <p className="sub mt-3">
          Hiển thị 500 dòng mới nhất. Xuất CSV để lấy toàn bộ {num(rows.length)} dòng.
        </p>
      )}
    </Panel>
  );
}
