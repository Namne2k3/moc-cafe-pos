import { type Table } from '#shared/model';
import { useCafe } from '@/shared/session/cafe-context';
import { QR } from '@/shared/ui/QR';

export function TableCode({ table }: { table: Table }) {
  const { session, shop } = useCafe();
  const value = session.public_url + '/goi-mon/' + table.token;
  return (
    <div className="table-code">
      <h2>{shop.name}</h2>
      <div>Quét mã để gọi món</div>
      <QR value={value} label={'QR ' + table.name} size={180} />
      <strong>{table.name}</strong>
      <small>{table.area}</small>
    </div>
  );
}
