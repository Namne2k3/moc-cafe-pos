import { useInventory } from '@/features/inventory/hooks/useInventoryQueries';
import { matches } from '@/shared/lib/format';
import { Banner, Empty, Loading } from '@/shared/ui/Feedback';
import { Panel } from '@/shared/ui/Layout';
import { Tabs } from '@/shared/ui/Navigation';
import { ArrowRight, PackageCheck, Truck } from 'lucide-react';
import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Adjust } from '../components/Adjust';
import { ImportPurchase } from '../components/ImportPurchase';
import { IngredientForm } from '../components/IngredientForm';
import { InventoryHeader } from '../components/InventoryHeader';
import { ItemDetail } from '../components/ItemDetail';
import { Moves } from '../components/Moves';
import { PurchaseForm } from '../components/PurchaseForm';
import { PurchasesTable } from '../components/PurchasesTable';
import { ReceiptDetail } from '../components/ReceiptDetail';
import { StockStats } from '../components/StockStats';
import { StockTable } from '../components/StockTable';
import { StockToolbar } from '../components/StockToolbar';
import { SupplierForm } from '../components/SupplierForm';
import { SuppliersTable } from '../components/SuppliersTable';
import { type Sheet } from '../types/inventory-sheet';

export default function Inventory() {
  const { data, error } = useInventory();
  const [params, updateParams] = useSearchParams();
  const tab = params.get('tab') || 'stock';
  const tabs = [
    ['stock', 'Tồn kho'],
    ['low', 'Cần nhập'],
    ['expiry', 'Hạn dùng'],
    ['receipts', 'Phiếu mua'],
    ['suppliers', 'Nhà cung cấp'],
    ['history', 'Lịch sử'],
  ] as const;
  const [sheet, show] = useState<Sheet>();
  const [q, set] = useState('');
  const close = () => show(undefined);
  if (!data) return <Loading error={error} />;
  const items = data.ingredients;
  const low = items.filter((i) => i.low && i.active);
  const expiry = items.filter((i) => i.expired || i.expiring);
  const rows = (tab === 'low' ? low : tab === 'expiry' ? expiry : items).filter((i) =>
    matches(q, i.name, i.supplier_name),
  );
  const due = data.purchases.filter((p) => p.state === 'received' && !p.paid_at);
  const purchases = data.purchases.filter((p) => matches(q, p.supplier_name, p.note, String(p.number)));
  const suppliers = data.suppliers.filter((s) => matches(q, s.name, s.phone));
  const canBuy = items.some((i) => i.active);
  const suggestions = rows.filter((i) => i.recommend > 0);
  return (
    <>
      <InventoryHeader tab={tab} show={show} canBuy={canBuy} />
      <StockStats items={items} low={low} expiry={expiry} due={due} />
      {!!data.purchases.some((p) => p.state === 'draft' && p.estimated) && tab !== 'receipts' && (
        <Banner tone="blue">
          <button
            className="text-link"
            onClick={() => {
              updateParams({ tab: 'receipts' });
              set('');
            }}
          >
            {data.purchases.filter((p) => p.state === 'draft' && p.estimated).length} phiếu dự trù chờ
            kiểm tra <ArrowRight size={15} />
          </button>
        </Banner>
      )}
      <Tabs
        items={tabs}
        value={tab}
        onChange={(v) => {
          updateParams({ tab: v });
          set('');
        }}
      />
      {tab === 'history' ? (
        <Moves />
      ) : (
        <Panel>
          <StockToolbar tab={tab} q={q} set={set} suggestions={suggestions} show={show} rows={rows} />
          {tab === 'receipts' ? (
            purchases.length ? (
              <PurchasesTable purchases={purchases} show={show} />
            ) : (
              <Empty title="Chưa có phiếu mua" icon={Truck} />
            )
          ) : tab === 'suppliers' ? (
            suppliers.length ? (
              <SuppliersTable suppliers={suppliers} show={show} />
            ) : (
              <Empty title="Chưa có nhà cung cấp" icon={Truck} />
            )
          ) : !rows.length ? (
            <Empty
              icon={PackageCheck}
              title={
                tab === 'low'
                  ? 'Không có nguyên liệu cần nhập'
                  : tab === 'expiry'
                    ? 'Không có lô cần kiểm tra'
                    : 'Chưa có nguyên liệu'
              }
            />
          ) : (
            <StockTable tab={tab} rows={rows} show={show} />
          )}
        </Panel>
      )}
      {sheet?.kind === 'ingredient' && (
        <IngredientForm item={sheet.item} suppliers={data.suppliers} onClose={close} />
      )}
      {sheet?.kind === 'supplier' && <SupplierForm supplier={sheet.supplier} onClose={close} />}
      {sheet?.kind === 'adjust' && <Adjust item={sheet.item} lot={sheet.lot} onClose={close} />}
      {sheet?.kind === 'xml' && (
        <ImportPurchase
          data={data}
          onClose={close}
          onImported={() => {
            close();
            set('');
            updateParams({ tab: 'receipts' });
          }}
        />
      )}
      {sheet?.kind === 'purchase' && (
        <PurchaseForm
          openFile={() => show({ kind: 'xml' })}
          purchase={sheet.purchase}
          suggest={sheet.suggest}
          data={data}
          onClose={close}
        />
      )}
      {sheet?.kind === 'receipt' && (
        <ReceiptDetail
          purchase={sheet.purchase}
          edit={() => show({ kind: 'purchase', purchase: sheet.purchase })}
          onClose={close}
        />
      )}
      {sheet?.kind === 'detail' && (
        <ItemDetail
          item={sheet.item}
          lots={data.lots.filter((l) => l.ingredient_id === sheet.item.id)}
          show={show}
          onClose={close}
        />
      )}
    </>
  );
}
