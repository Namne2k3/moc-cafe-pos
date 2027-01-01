import type { Customer, Promotion } from '#shared/model';
import { useCustomerSearch, usePromotions } from '@/features/customers/hooks/useCustomersQueries';
import { download } from '@/shared/lib/files';
import { money } from '@/shared/lib/format';
import { useCafe } from '@/shared/session/cafe-context';
import { Button } from '@/shared/ui/Button';
import { ExportBtn } from '@/shared/ui/ExportBtn';
import { Empty, Loading } from '@/shared/ui/Feedback';
import { PageHead, Panel } from '@/shared/ui/Layout';
import { Pager, Tabs } from '@/shared/ui/Navigation';
import { SearchBox } from '@/shared/ui/SearchBox';
import { ContactRound, Plus, Tag, UserPlus, UsersRound } from 'lucide-react';
import { useState } from 'react';
import { CustomerForm } from '../components/CustomerForm';
import { CustomerTable } from '../components/CustomerTable';
import { Member } from '../components/Member';
import { PromoForm } from '../components/PromoForm';
import { PromotionCards } from '../components/PromotionCards';

export default function Customers() {
  const { manage, shop } = useCafe();
  const [q, search] = useState(''),
    [tab, setTab] = useState('members');
  const [offset, setOffset] = useState(0);
  const [member, setMember] = useState<Customer | null>(),
    [promo, setPromo] = useState<Promotion | null>(),
    [selected, select] = useState<string>();
  const { data, error } = useCustomerSearch(q, offset);
  const offers = usePromotions();
  return (
    <>
      <PageHead
        title="Khách hàng"
        sub={
          'Tích 1 điểm cho mỗi ' +
          money(shop.earn_every) +
          (shop.point_value ? ' · 1 điểm đổi ' + money(shop.point_value) : '')
        }
      >
        {tab === 'members' ? (
          <Button variant="green" icon={UserPlus} onClick={() => setMember(null)}>
            Thêm thành viên
          </Button>
        ) : (
          manage && (
            <Button variant="green" icon={Plus} onClick={() => setPromo(null)}>
              Tạo mã ưu đãi
            </Button>
          )
        )}
      </PageHead>
      <Tabs
        value={tab}
        onChange={setTab}
        items={[
          [
            'members',
            <>
              <UsersRound size={17} />
              Thành viên
            </>,
          ],
          [
            'offers',
            <>
              <Tag size={17} />
              Khuyến mãi
            </>,
          ],
        ]}
      />
      {tab === 'members' ? (
        <Panel>
          <div className="toolbar push mb-3">
            <SearchBox
              value={q}
              onValue={(v) => {
                search(v);
                setOffset(0);
              }}
              placeholder="Tên khách hoặc số điện thoại…"
            />
            {manage && data?.length ? (
              <ExportBtn
                label="Xuất trang này"
                onClick={() =>
                  download('thanh-vien', [
                    ['Khách hàng', 'Điện thoại', 'Điểm', 'Số lần', 'Tổng tiền', 'Lần cuối'],
                    ...data.map((c) => [c.name, c.phone, c.points, c.visits, c.spent, c.last_visit]),
                  ])
                }
              />
            ) : null}
          </div>
          {!data ? (
            <Loading error={error} />
          ) : (
            <>
              {data.length ? (
                <CustomerTable data={data} select={select} />
              ) : (
                <Empty icon={ContactRound} title="Chưa tìm thấy thành viên" />
              )}
              <Pager offset={offset} setOffset={setOffset} count={data.length} limit={100} />
            </>
          )}
        </Panel>
      ) : !offers.data ? (
        <Loading error={offers.error} />
      ) : offers.data.length ? (
        <PromotionCards offers={offers.data} manage={manage} setPromo={setPromo} />
      ) : (
        <Panel>
          <Empty title="Chưa có mã khuyến mãi" icon={Tag} />
        </Panel>
      )}
      {member !== undefined && (
        <CustomerForm customer={member || undefined} onClose={() => setMember(undefined)} />
      )}
      {promo !== undefined && (
        <PromoForm promotion={promo || undefined} onClose={() => setPromo(undefined)} />
      )}
      {selected && (
        <Member
          id={selected}
          edit={(m) => {
            select(undefined);
            setMember(m);
          }}
          onClose={() => select(undefined)}
        />
      )}
    </>
  );
}
