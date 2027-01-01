import { Button } from '@/shared/ui/Button';
import { PageHead } from '@/shared/ui/Layout';
import { FilePlus2, PackageOpen, Plus } from 'lucide-react';
import { type Sheet } from '../types/inventory-sheet';

type Props = { tab: string; show: (next: Sheet) => void; canBuy: boolean };

export function InventoryHeader({ tab, show, canBuy }: Props) {
  return (
    <PageHead title="Kho hàng" sub="Tồn theo lô · Ưu tiên xuất lô có hạn gần nhất">
      {tab === 'suppliers' ? (
        <Button variant="green" icon={Plus} onClick={() => show({ kind: 'supplier' })}>
          Thêm nhà cung cấp
        </Button>
      ) : (
        <>
          {tab === 'receipts' && (
            <Button icon={FilePlus2} disabled={!canBuy} onClick={() => show({ kind: 'xml' })}>
              Nhập XML
            </Button>
          )}
          <Button icon={Plus} onClick={() => show({ kind: 'ingredient' })}>
            Thêm nguyên liệu
          </Button>
          <Button
            variant="green"
            disabled={!canBuy}
            icon={PackageOpen}
            onClick={() => show({ kind: 'purchase' })}
          >
            Nhập hàng
          </Button>
        </>
      )}
    </PageHead>
  );
}
