import { normalizePhone } from '#shared/domain';
import { type Customer } from '#shared/model';
import { customersApi } from '@/features/customers/api/customers.api';
import { useCustomerSearch } from '@/features/customers/hooks/useCustomersQueries';
import { useAction } from '@/shared/hooks/useAction';
import { num } from '@/shared/lib/format';
import { Button } from '@/shared/ui/Button';
import { Empty, Loading } from '@/shared/ui/Feedback';
import { Input } from '@/shared/ui/Fields';
import { Form, FormActions } from '@/shared/ui/Form';
import { Modal } from '@/shared/ui/Modal';
import { SearchBox } from '@/shared/ui/SearchBox';
import { Chip } from '@/shared/ui/Status';
import { type Close } from '@/shared/ui/types';
import { UserPlus, UserRound } from 'lucide-react';
import { useState } from 'react';

export function MemberSelect({
  onSelect,
  onClose,
}: { onSelect: (customer: Customer | null) => void } & Close) {
  const [q, setQ] = useState(''),
    [add, setAdd] = useState(false),
    [name, setName] = useState(''),
    [phone, setPhone] = useState('');
  const { data, error } = useCustomerSearch(q);
  const { run, busy } = useAction();
  function select(c: Customer | null) {
    onSelect(c);
    onClose();
  }
  return (
    <Modal title={add ? 'Thêm thành viên' : 'Chọn khách hàng'} onClose={onClose}>
      {add ? (
        <Form
          submit={async () => {
            const r = await run(
              customersApi.save,
              { name, phone, birthday: null },
              'Đã thêm thành viên',
            );
            if (r)
              select({
                id: r.id,
                name,
                phone: normalizePhone(phone),
                birthday: null,
                note: '',
                visits: 0,
                points: 0,
                spent: 0,
                last_visit: null,
              });
          }}
        >
          <Input label="Tên khách" value={name} onValue={setName} required autoFocus />
          <Input label="Số điện thoại" value={phone} onValue={setPhone} type="tel" required />
          <FormActions busy={busy} onClose={() => setAdd(false)} label="Lưu & chọn" />
        </Form>
      ) : (
        <div className="stack">
          <SearchBox value={q} onValue={setQ} placeholder="Tên hoặc số điện thoại…" autoFocus />
          <div className="row-flex">
            <Button variant="light" icon={UserRound} onClick={() => select(null)}>
              Khách lẻ
            </Button>
            <Button
              icon={UserPlus}
              variant="tinted"
              onClick={() => {
                setPhone(/^[\d+]+$/.test(q) ? q : '');
                setAdd(true);
              }}
            >
              Thêm khách
            </Button>
          </div>
          {!data ? (
            <Loading error={error} short />
          ) : (
            <div className="member-picker">
              {data.map((c) => (
                <button key={c.id} onClick={() => select(c)}>
                  <div>
                    <strong>{c.name}</strong>
                    <p className="sub">{c.phone}</p>
                  </div>
                  <Chip tone="green">{num(c.points)} điểm</Chip>
                </button>
              ))}
              {!data.length && <Empty title="Chưa tìm thấy thành viên" />}
            </div>
          )}
        </div>
      )}
    </Modal>
  );
}
