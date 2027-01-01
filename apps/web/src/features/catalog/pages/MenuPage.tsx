import { type Product } from '#shared/model';
import { catalogApi } from '@/features/catalog/api/catalog.api';
import { useCatalog } from '@/features/catalog/hooks/useCatalogQueries';
import { useInventory } from '@/features/inventory/hooks/useInventoryQueries';
import { useAction } from '@/shared/hooks/useAction';
import { download } from '@/shared/lib/files';
import { matches, money, num } from '@/shared/lib/format';
import { useCafe } from '@/shared/session/cafe-context';
import { Button, IconButton } from '@/shared/ui/Button';
import { ExportBtn } from '@/shared/ui/ExportBtn';
import { Empty, Loading } from '@/shared/ui/Feedback';
import { Select } from '@/shared/ui/Fields';
import { PageHead, Panel } from '@/shared/ui/Layout';
import { Photo } from '@/shared/ui/Photo';
import { SearchBox } from '@/shared/ui/SearchBox';
import { Chip } from '@/shared/ui/Status';
import { Coffee, Edit3, Plus } from 'lucide-react';
import { useState } from 'react';
import { ProductForm } from '../components/ProductForm';

export default function Menu() {
  const c = useCafe();
  const { data, error } = useCatalog();
  const inv = useInventory();
  const [group, filter] = useState(''),
    [q, search] = useState(''),
    [edit, setEdit] = useState<Product | null>();
  const { busy, run } = useAction();
  if (!data || !inv.data) return <Loading error={error || inv.error} />;
  const groups = [...new Set(data.products.map((p) => p.category))];
  const rows = data.products.filter(
    (p) => (!group || p.category === group) && matches(q, p.category, p.name),
  );
  return (
    <>
      <PageHead
        title="Thực đơn"
        sub={
          data.products.length +
          ' món · ' +
          groups.length +
          ' nhóm · ' +
          data.products.filter((p) => p.active && p.available !== 0).length +
          ' đang bán'
        }
      >
        <ExportBtn
          onClick={() =>
            download('thuc-don', [
              [
                'Món',
                'Nhóm',
                'Giá',
                'Giá vốn dự tính',
                'Số phần có thể bán',
                'Kinh doanh',
                'Công thức',
                'Món thêm',
              ],
              ...rows.map((p) => [
                p.name,
                p.category,
                p.price,
                p.est_cost,
                p.available,
                p.active ? 'Đang bán' : 'Đã ẩn',
                p.recipe
                  ?.map((r) => {
                    const i = inv.data?.ingredients.find((i) => i.id === r.ingredient_id);
                    return i?.name + ' ' + r.quantity + ' ' + i?.unit;
                  })
                  .join(' · '),
                p.toppings?.map((t) => t.name + ' +' + t.extra).join(' · '),
              ]),
            ])
          }
        />
        <Button icon={Plus} variant="green" onClick={() => setEdit(null)}>
          Thêm món
        </Button>
      </PageHead>
      <Panel>
        <div className="toolbar push mb-3">
          <SearchBox placeholder="Tìm món hoặc nhóm…" value={q} onValue={search} />
          <Select value={group} onValue={filter} aria-label="Nhóm món">
            <option value="">Tất cả nhóm</option>
            {groups.map((g) => (
              <option key={g}>{g}</option>
            ))}
          </Select>
        </div>
        {!rows.length ? (
          <Empty
            title={data.products.length ? 'Không tìm thấy món' : 'Tạo thực đơn đầu tiên'}
            icon={Coffee}
            sub="Mỗi món có thể gắn định mức nguyên liệu để tự động trừ kho."
          >
            {c.owner && !data.products.length && !inv.data.ingredients.length && !data.tables.length && (
              <Button
                variant="green"
                busy={busy}
                onClick={() =>
                  void run(
                    catalogApi.starter,
                    {},
                    'Đã tạo 16 món và 12 bàn. Hãy nhập kho trước khi bán.',
                  )
                }
              >
                Dùng thực đơn gợi ý
              </Button>
            )}
          </Empty>
        ) : (
          <div className="table-wrap">
            <table className="table moc-table">
              <thead>
                <tr>
                  <th>Tên món</th>
                  <th>Nhóm món</th>
                  <th>Giá bán</th>
                  <th>Giá vốn ước tính</th>
                  <th>Có thể bán</th>
                  <th>Trạng thái</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {rows.map((p) => (
                  <tr key={p.id} className="clickable" onClick={() => setEdit(p)}>
                    <td>
                      <div className="inline-center">
                        <Photo src={p.photo} size={46} />
                        <div>
                          <strong>{p.name}</strong>
                          <div className="sub">
                            {p.variants.length
                              ? 'Chuẩn · ' + p.variants.map((v) => v.name).join(' · ')
                              : 'Cỡ chuẩn'}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td>{p.category}</td>
                    <td>
                      <strong>{money(p.price)}</strong>
                    </td>
                    <td>
                      {p.recipe?.length ? (
                        money(p.est_cost || 0)
                      ) : (
                        <Chip tone="amber">Chưa có công thức</Chip>
                      )}
                    </td>
                    <td>{p.available === null ? '—' : num(p.available) + ' phần'}</td>
                    <td>
                      <Chip tone={!p.active ? 'gray' : p.available === 0 ? 'red' : 'green'} dot>
                        {!p.active ? 'Đã ẩn' : p.available === 0 ? 'Hết nguyên liệu' : 'Đang bán'}
                      </Chip>
                    </td>
                    <td>
                      <IconButton icon={Edit3} label={'Sửa ' + p.name} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>
      {edit !== undefined && (
        <ProductForm
          product={edit || undefined}
          groups={groups}
          ingredients={inv.data.ingredients}
          onClose={() => setEdit(undefined)}
        />
      )}
    </>
  );
}
