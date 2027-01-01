import { methods, type Method, type Purchase } from '#shared/model';
import { inventoryApi } from '@/features/inventory/api/inventory.api';
import { useAction } from '@/shared/hooks/useAction';
import { download } from '@/shared/lib/files';
import { fullDate, money, num, stamp } from '@/shared/lib/format';
import { Button } from '@/shared/ui/Button';
import { ExportBtn } from '@/shared/ui/ExportBtn';
import { Banner } from '@/shared/ui/Feedback';
import { Select } from '@/shared/ui/Fields';
import { SummaryRow } from '@/shared/ui/Layout';
import { Confirm, Modal } from '@/shared/ui/Modal';
import { Chip } from '@/shared/ui/Status';
import { type Close } from '@/shared/ui/types';
import { useState } from 'react';

export function ReceiptDetail({
  purchase: p,
  edit,
  onClose,
}: { purchase: Purchase; edit: () => void } & Close) {
  const { run, busy } = useAction();
  const [method, set] = useState<Method | ' '>(' ');
  const [cancel, confirm] = useState(false);
  async function process(action: 'cancel' | 'pay' | 'receive') {
    if (
      await run(
        inventoryApi.process(p.id),
        { action, method: method === ' ' ? null : method },
        'Đã xử lý phiếu mua',
      )
    )
      onClose();
  }
  return (
    <Modal
      title={'Phiếu mua #' + p.number}
      sub={(p.supplier_name || 'Chưa chọn nhà cung cấp') + ' · ' + stamp(p.created_at)}
      onClose={onClose}
    >
      <div className="stack">
        {p.lines.map((l, i) => (
          <div className="row-flex" key={i}>
            <div>
              <strong>{l.name}</strong>
              <p className="sub">
                {num(l.quantity)} {l.unit}
                {l.expires_on ? ' · HSD ' + fullDate(l.expires_on) : ''}
              </p>
            </div>
            <b>{money(l.cost)}</b>
          </div>
        ))}
        <SummaryRow label="Tổng cộng" strong>
          {money(p.total)}
        </SummaryRow>
        {!!p.note && <p>{p.note}</p>}
        <ExportBtn
          label="Tải phiếu mua"
          onClick={() =>
            download('phieu-mua-' + p.number, [
              ['Nhà cung cấp', p.supplier_name],
              ['Số phiếu', p.number],
              ['Nguyên liệu', 'Số lượng', 'Đơn vị', 'Thành tiền (₫)', 'Hạn dùng'],
              ...p.lines.map((l) => [l.name, l.quantity, l.unit, l.cost, l.expires_on]),
              ['Tổng cộng', '', '', p.total],
            ])
          }
        />
        {p.estimated && p.state === 'draft' && (
          <Banner tone="blue">
            Đây là phiếu dự trù. Kiểm tra giá, số lượng và hạn dùng trước khi ghi nhận hàng thực nhận.
          </Banner>
        )}
        {p.state === 'cancelled' ? (
          <Chip>Đã hủy</Chip>
        ) : p.paid_at ? (
          <Chip tone="green">Đã thanh toán · {stamp(p.paid_at)}</Chip>
        ) : (
          <>
            {!p.estimated && (
              <Select label="Chi trả" value={method} onValue={(v) => set(v as Method | ' ')}>
                <option value=" ">
                  {p.state === 'draft' ? 'Chưa trả · Ghi nợ' : 'Chọn phương thức đã chi'}
                </option>
                {Object.entries(methods).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </Select>
            )}
            <div className="actions">
              {p.state === 'draft' ? (
                <>
                  <Button variant="danger-soft" onClick={() => confirm(true)}>
                    Hủy phiếu
                  </Button>
                  <Button variant={p.estimated ? 'green' : 'plain'} onClick={edit}>
                    {p.estimated ? 'Kiểm tra dự trù' : 'Chỉnh sửa'}
                  </Button>
                  {!p.estimated && (
                    <Button variant="green" busy={busy} onClick={() => void process('receive')}>
                      Nhận hàng
                    </Button>
                  )}
                </>
              ) : (
                <Button
                  wide
                  variant="green"
                  disabled={!method.trim()}
                  busy={busy}
                  onClick={() => void process('pay')}
                >
                  Ghi đã trả {money(p.total)}
                </Button>
              )}
            </div>
          </>
        )}
        {cancel && (
          <Confirm
            title="Hủy phiếu nháp?"
            danger
            busy={busy}
            accept={() => void process('cancel')}
            onClose={() => confirm(false)}
          >
            Phiếu #{p.number} sẽ không được nhập kho.
          </Confirm>
        )}
      </div>
    </Modal>
  );
}
