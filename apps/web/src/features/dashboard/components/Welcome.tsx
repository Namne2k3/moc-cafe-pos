import { catalogApi } from '@/features/catalog/api/catalog.api';
import { useCatalog } from '@/features/catalog/hooks/useCatalogQueries';
import { useAction } from '@/shared/hooks/useAction';
import { useCafe } from '@/shared/session/cafe-context';
import { Button } from '@/shared/ui/Button';
import { Panel } from '@/shared/ui/Layout';
import { useNavigate } from 'react-router-dom';

export function Welcome() {
  const c = useCafe(),
    navigate = useNavigate();
  const { data } = useCatalog();
  const { busy, run } = useAction();
  if (!data || !c.owner || c.session.mode === 'demo' || (data.products.length && c.shift)) return null;
  const empty = !data.products.length && !data.tables.length;
  return (
    <Panel className="getting-started">
      <div className="row-flex">
        <div>
          <h2>{empty ? 'Chuẩn bị cho ngày mở quán' : 'Sẵn sàng mở ca'}</h2>
          <p className="sub">
            {empty
              ? 'Dùng 16 món, công thức và 12 bàn có sẵn, hoặc tự tạo thực đơn. Tồn kho khởi đầu bằng 0.'
              : 'Kiểm tra giá và nhập số lượng thực tế trong kho trước khi bán.'}
          </p>
        </div>
        <div className="actions">
          {empty ? (
            <>
              <Button variant="white" onClick={() => navigate('/bao-cao?view=ke-hoach')}>
                Tính hòa vốn
              </Button>
              <Button variant="white" onClick={() => navigate('/thuc-don')}>
                Tự tạo món
              </Button>
              <Button
                busy={busy}
                variant="green"
                onClick={() => void run(catalogApi.starter, {}, 'Đã tạo thực đơn và bàn · hãy nhập kho')}
              >
                Dùng thực đơn gợi ý
              </Button>
            </>
          ) : (
            <>
              <Button onClick={() => navigate('/kho')}>Nhập kho</Button>
              <Button variant="green" onClick={c.openShift}>
                Mở ca
              </Button>
            </>
          )}
        </div>
      </div>
    </Panel>
  );
}
