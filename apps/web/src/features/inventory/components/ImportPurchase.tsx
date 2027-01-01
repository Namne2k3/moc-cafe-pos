import { roundQty } from '#shared/domain';
import type { Inventory, PurchaseLine } from '#shared/model';
import { inventoryApi } from '@/features/inventory/api/inventory.api';
import { useAction } from '@/shared/hooks/useAction';
import { fullDate, money } from '@/shared/lib/format';
import { Banner } from '@/shared/ui/Feedback';
import { CheckBox, Select } from '@/shared/ui/Fields';
import { Form, FormActions } from '@/shared/ui/Form';
import { SummaryRow } from '@/shared/ui/Layout';
import { Modal } from '@/shared/ui/Modal';
import { Chip } from '@/shared/ui/Status';
import { type Close } from '@/shared/ui/types';
import { FileUp } from 'lucide-react';
import { useState } from 'react';
import { factorFor, mapPurchase, parsePurchase, type PurchaseFile } from '../lib/purchase-file';
import { ImportLines } from './ImportLines';

export function ImportPurchase({
  data,
  onClose,
  onImported,
}: { data: Inventory; onImported: () => void } & Close) {
  const [file, setFile] = useState<PurchaseFile>();
  const [lines, setLines] = useState<PurchaseLine[]>([]);
  const [supplier, choose] = useState('');
  const [error, report] = useState('');
  const [confirmed, confirm] = useState(false);
  const [loading, load] = useState(false);
  const { run, busy } = useAction();
  const total = lines.reduce((s, l) => s + l.cost, 0);
  const missing = lines.filter((l) => !l.ingredient_id || !l.quantity || !l.source?.factor).length;
  const key = file ? [file.tax, file.series, file.number].join(':') : '';
  const old = key && data.purchases.find((p) => p.invoice_ref === key && p.state !== 'cancelled');
  async function read(blob: File) {
    report('');
    load(true);
    confirm(false);
    setFile(undefined);
    try {
      if (blob.size > 2097152) throw Error('Chỉ hỗ trợ tệp XML đến 2 MB.');
      const next = parsePurchase(await blob.text());
      const mapped = mapPurchase(next, data);
      setFile(next);
      setLines(mapped.lines);
      choose(mapped.supplier_id);
    } catch (e) {
      report(e instanceof Error ? e.message : 'Không đọc được hóa đơn.');
    } finally {
      load(false);
    }
  }
  function update(i: number, patch: Partial<PurchaseLine>) {
    setLines(lines.map((l, index) => (index === i ? { ...l, ...patch } : l)));
    confirm(false);
  }
  function match(i: number, id: string, factor?: number) {
    const row = file!.rows[i];
    const item = data.ingredients.find((a) => a.id === id);
    const multiplier = factor ?? factorFor(row, item);
    update(i, {
      ingredient_id: id,
      quantity: roundQty(multiplier * row.quantity),
      source: { label: row.label, unit: row.unit, factor: multiplier },
    });
  }
  async function save() {
    if (!file || old || missing || !confirmed || file.total !== total) return;
    const { day, number, tax, series } = file;
    const ok = await run(
      inventoryApi.purchase,
      {
        document: { day, number, tax, series, total },
        lines,
        supplier_id: supplier || null,
        receive: false,
        method: null,
        due_on: null,
        note: ('HĐ ' + series + ' · ' + number + ' · ' + fullDate(day) + ' · ' + file.supplier).slice(
          0,
          500,
        ),
      },
      'Đã tạo phiếu nháp từ XML',
    );
    if (ok) onImported();
  }
  return (
    <Modal
      title="Nhập từ hóa đơn XML"
      sub="Đọc tại máy · Tệp gốc không được gửi lên máy chủ"
      size="lg"
      onClose={onClose}
    >
      <Form submit={save}>
        <label className="file-pick">
          <FileUp size={20} />
          <strong>{loading ? 'Đang đọc…' : file ? 'Đổi tệp XML' : 'Chọn hóa đơn điện tử (.xml)'}</strong>
          <input
            type="file"
            aria-label="Chọn tệp XML"
            accept=".xml,text/xml,application/xml"
            disabled={loading || busy}
            onChange={(e) => {
              const blob = e.target.files?.[0];
              e.target.value = '';
              if (blob) void read(blob);
            }}
          />
        </label>
        {error && <Banner tone="red">{error}</Banner>}
        {!file ? (
          <div className="sub">
            Chọn một hóa đơn hàng hóa bằng VND, tối đa 100 dòng và 2 MB. Ứng dụng đọc số hóa đơn, nhà
            cung cấp, tên hàng, đơn vị, số lượng và tiền. Công cụ này không xác minh chữ ký số.
          </div>
        ) : (
          <>
            <div className="row-flex">
              <div>
                <strong>{file.supplier}</strong>
                <div className="sub">
                  MST {file.tax} · {file.series} · Số {file.number} · {fullDate(file.day)}
                </div>
              </div>
              <Chip tone="green">{file.rows.length} dòng</Chip>
            </div>
            {old ? (
              <Banner tone="red">
                Hóa đơn đã có trong phiếu mua #{old.number}. Hãy mở phiếu này trong Kho hàng.
              </Banner>
            ) : (
              <>
                <Select label="Nhà cung cấp" value={supplier} onValue={choose}>
                  <option value="">Chưa liên kết</option>
                  {data.suppliers
                    .filter((s) => s.active)
                    .map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                </Select>
                <Banner tone="blue">
                  Mỗi dòng được ghép theo lần nhập gần nhất hoặc tên trùng khớp. Tổng thanh toán được
                  phân bổ theo tỷ trọng thành tiền từng dòng. Kiểm tra quy đổi và sửa giá vốn nếu cần.
                </Banner>
                <ImportLines lines={lines} file={file} data={data} match={match} update={update} />
                <SummaryRow label="Tổng thanh toán trên hóa đơn" strong>
                  {money(file.total)}
                </SummaryRow>
                {missing > 0 ? (
                  <Banner>Còn {missing} dòng cần ghép nguyên liệu hoặc đặt hệ số quy đổi.</Banner>
                ) : total !== file.total ? (
                  <Banner tone="red">
                    Tổng giá vốn {money(total)} chưa khớp. Chênh lệch {money(total - file.total)}.
                  </Banner>
                ) : (
                  <CheckBox checked={confirmed} onValue={confirm}>
                    Đã kiểm tra nguyên liệu, đơn vị và tổng tiền.
                  </CheckBox>
                )}
                <FormActions
                  label="Lưu phiếu nháp từ XML"
                  busy={busy}
                  disabled={!confirmed || !!missing || file.total !== total}
                  onClose={onClose}
                />
              </>
            )}
          </>
        )}
      </Form>
    </Modal>
  );
}
