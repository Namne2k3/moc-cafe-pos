import { useInventory } from '@/features/inventory/hooks/useInventoryQueries';
import { num } from '@/shared/lib/format';
import { Empty, Loading } from '@/shared/ui/Feedback';
import { Panel } from '@/shared/ui/Layout';
import { Chip } from '@/shared/ui/Status';
import { ChevronRight, PackageOpen } from 'lucide-react';
import { Link } from 'react-router-dom';

export function Restock() {
  const { data, error } = useInventory();
  const low = data?.ingredients.filter((i) => i.low && i.active) || [];
  return (
    <Panel
      className="restock"
      title={<>Cần nhập hàng {low.length > 0 && <Chip tone="amber">{low.length}</Chip>}</>}
      extra={
        <Link to="/kho?tab=low" className="text-link">
          Xem kho <ChevronRight size={15} />
        </Link>
      }
    >
      {!data ? (
        <Loading short error={error} />
      ) : !low.length ? (
        <Empty title="Đủ nguyên liệu" icon={PackageOpen} />
      ) : (
        <div className="stack">
          {low.slice(0, 5).map((i) => (
            <div className="stock-alert" key={i.id}>
              <div className="row-flex">
                <strong>{i.name}</strong>
                <span>
                  {num(i.available)} {i.unit}
                </span>
              </div>
              <div className="progress">
                <div
                  className="progress-bar"
                  style={{
                    width: Math.min(100, (i.available / (i.target || i.minimum || 1)) * 100) + '%',
                  }}
                />
              </div>
            </div>
          ))}
        </div>
      )}
    </Panel>
  );
}
