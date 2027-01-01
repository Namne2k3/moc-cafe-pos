import { addDays, dateVN } from '#shared/domain';
import {
  methods,
  type Inventory as Data,
  type Ingredient,
  type Method,
  type Purchase,
  type PurchaseLine,
} from '#shared/model';
import { inventoryApi } from '@/features/inventory/api/inventory.api';
import { useAction } from '@/shared/hooks/useAction';
import { money } from '@/shared/lib/format';
import { Button, IconButton } from '@/shared/ui/Button';
import { Banner } from '@/shared/ui/Feedback';
import { Area, CheckBox, Input, NumberField, Select } from '@/shared/ui/Fields';
import { Form, FormActions } from '@/shared/ui/Form';
import { Modal } from '@/shared/ui/Modal';
import { type Close } from '@/shared/ui/types';
import { FilePlus2, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';

const emptyLine = (): PurchaseLine => ({ ingredient_id: '', quantity: 1, cost: 0, expires_on: null });

export function PurchaseForm({
  purchase: p,
  suggest,
  data,
  onClose,
  openFile,
}: { purchase?: Purchase; suggest?: Ingredient[]; data: Data; openFile: () => void } & Close) {
  const { run, busy } = useAction();
  const ids = [...new Set(suggest?.map((i) => i.supplier_id))];
  const [supplier, pick] = useState(p?.supplier_id || (ids.length === 1 ? ids[0] : null) || '');
  const [lines, set] = useState<PurchaseLine[]>(
    p?.lines ||
      suggest?.map((i) => ({
        ingredient_id: i.id,
        quantity: i.recommend,
        cost: Math.round((i.unit_cost || i.last_cost || 0) * i.recommend),
        expires_on: null,
      })) || [emptyLine()],
  );
  const [method, select] = useState<Method | ''>('');
  const [due, setDue] = useState(p?.due_on || addDays(dateVN(), 7));
  const [note, setNote] = useState(p?.note || '');
  const [receive, toggle] = useState(!p && !suggest);
  const total = lines.reduce((s, l) => s + l.cost, 0);
  function update(idx: number, entry: Partial<PurchaseLine>) {
    set(lines.map((l, i) => (i === idx ? { ...l, ...entry } : l)));
  }
  const save = async () => {
    if (
      await run(
        inventoryApi.purchase,
        {
          id: p?.id,
          supplier_id: supplier || null,
          lines,
          due_on: due && !method ? due : null,
          note,
          receive,
          method: (receive && method) || null,
        },
        receive ? 'Đã nhập hàng vào kho' : 'Đã lưu phiếu mua nháp',
      )
    )
      onClose();
  };
  return (
    <Modal title={p ? 'Sửa phiếu mua #' + p.number : 'Tạo phiếu nhập hàng'} size="lg" onClose={onClose}>
      <Form submit={save}>
        {!p && !suggest && !lines.some((l) => l.ingredient_id) && (
          <Button variant="tinted" icon={FilePlus2} onClick={openFile}>
            Nhập từ hóa đơn XML
          </Button>
        )}
        {p?.invoice_ref && (
          <Banner tone="blue">
            Hóa đơn {p.invoice_ref} · Tổng phải khớp {money(p.invoice_total || 0)}.
          </Banner>
        )}
        {(suggest || p?.estimated) && (
          <Banner tone="blue">
            Đề xuất theo định mức, tồn dùng được và 7 ngày tiêu thụ. Kiểm tra đơn vị, giá và nhà cung cấp
            trước khi nhận hàng.
          </Banner>
        )}
        <Select label="Nhà cung cấp" value={supplier} onValue={pick}>
          <option value="">Chưa chọn</option>
          {data.suppliers
            .filter((s) => s.active || s.id === supplier)
            .map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
        </Select>
        {lines.map((l, i) => {
          const item = data.ingredients.find((a) => a.id === l.ingredient_id);
          return (
            <div key={i} className="purchase-line">
              <div className="row-flex">
                <Select
                  label={'Nguyên liệu ' + (i + 1)}
                  required
                  value={l.ingredient_id}
                  onValue={(ingredient_id) => update(i, { ingredient_id, source: undefined })}
                >
                  <option value="">Chọn nguyên liệu</option>
                  {data.ingredients
                    .filter((a) => a.active)
                    .map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.name} · {a.unit}
                      </option>
                    ))}
                </Select>
                <IconButton
                  size="sm"
                  label="Bỏ dòng"
                  icon={Trash2}
                  disabled={lines.length === 1}
                  onClick={() => set(lines.filter((_, idx) => i !== idx))}
                />
              </div>
              <div className="grid3">
                <NumberField
                  decimal
                  label={'Số lượng (' + (item?.unit || 'đơn vị') + ')'}
                  min={0.001}
                  value={l.quantity}
                  onValue={(quantity) => update(i, { quantity })}
                />
                <NumberField
                  label="Thành tiền cả lô (₫)"
                  value={l.cost}
                  onValue={(cost) => update(i, { cost })}
                  hint={l.quantity ? money(l.cost / l.quantity) + ' / ' + (item?.unit || 'đơn vị') : ''}
                />
                <Input
                  label="Hạn dùng"
                  type="date"
                  min={dateVN()}
                  value={l.expires_on || ''}
                  onValue={(v) => update(i, { expires_on: v || null })}
                />
              </div>
            </div>
          );
        })}
        <div className="row-flex">
          <Button
            icon={Plus}
            onClick={() => set([...lines, emptyLine()])}
            disabled={lines.length >= 100}
            size="sm"
          >
            Thêm dòng
          </Button>
          <strong>{money(total)}</strong>
        </div>
        <Area label="Ghi chú, số hóa đơn nhập" value={note} onValue={setNote} />
        <CheckBox checked={receive} onValue={toggle}>
          Đã nhận hàng, cộng số lượng vào kho ngay
        </CheckBox>
        {receive && total > 0 && (
          <Select
            label="Thanh toán nhà cung cấp"
            value={method}
            onValue={(v) => select(v as Method | '')}
          >
            <option value="">Chưa trả · Ghi công nợ</option>
            {Object.entries(methods).map(([k, v]) => (
              <option key={k} value={k}>
                Đã trả · {v}
              </option>
            ))}
          </Select>
        )}
        {!method && !!total && <Input label="Hạn thanh toán" type="date" value={due} onValue={setDue} />}
        {receive && !total && <Banner>Giá nhập đang bằng 0 ₫. Lô này sẽ có giá vốn bằng 0.</Banner>}
        <FormActions
          label={receive ? 'Xác nhận nhập hàng' : 'Lưu phiếu nháp'}
          onClose={onClose}
          busy={busy}
        />
      </Form>
    </Modal>
  );
}
