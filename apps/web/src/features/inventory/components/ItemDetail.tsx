import { addDays, dateVN } from '#shared/domain';
import { type Ingredient, type Lot } from '#shared/model';
import { fullDate, money, num } from '@/shared/lib/format';
import { Button, IconButton } from '@/shared/ui/Button';
import { Banner } from '@/shared/ui/Feedback';
import { Modal } from '@/shared/ui/Modal';
import { Chip } from '@/shared/ui/Status';
import { type Close } from '@/shared/ui/types';
import { Edit3, Scale, Trash2 } from 'lucide-react';
import { type Sheet } from '../types/inventory-sheet';
import { Moves } from './Moves';

export function ItemDetail({
  item: i,
  lots,
  show,
  onClose,
}: { item: Ingredient; lots: Lot[]; show: (v: Sheet) => void } & Close) {
  return (
    <Modal
      size="lg"
      title={i.name}
      sub={
        'Còn dùng được ' +
        num(i.available) +
        ' ' +
        i.unit +
        ' · Giá vốn bình quân ' +
        money(i.unit_cost) +
        ' / ' +
        i.unit
      }
      onClose={onClose}
    >
      <div className="stack">
        <div className="actions">
          <Button icon={Edit3} onClick={() => show({ kind: 'ingredient', item: i })}>
            Chỉnh sửa
          </Button>
          <Button
            icon={Scale}
            variant="green"
            disabled={!i.active}
            onClick={() => show({ kind: 'adjust', item: i })}
          >
            Kiểm kê / Hao hụt
          </Button>
        </div>
        <Banner tone="blue">
          Bình quân {num(i.daily)} {i.unit}/ngày trong 7 ngày. Tối thiểu {num(i.minimum)} {i.unit}. Mục
          tiêu {num(i.target)} {i.unit}.{' '}
          {i.recommend ? 'Đề xuất nhập ' + num(i.recommend) + ' ' + i.unit + '.' : ''}
        </Banner>
        <h3>Các lô còn hàng</h3>
        {lots.length ? (
          lots.map((l) => (
            <div key={l.id} className="row-flex">
              <div className="grow">
                <strong>
                  {num(l.qty)} {i.unit} · {money(l.cost)}
                </strong>
                <p className="sub">
                  {l.number ? '#' + l.number + ' · ' : ''}Nhập {fullDate(l.received_at)}
                </p>
              </div>
              {l.expires_on ? (
                <Chip
                  tone={
                    l.expires_on < dateVN()
                      ? 'red'
                      : l.expires_on <= addDays(dateVN(), 3)
                        ? 'amber'
                        : 'green'
                  }
                >
                  HSD {fullDate(l.expires_on)}
                </Chip>
              ) : (
                <Chip>Không hạn</Chip>
              )}
              <IconButton
                variant="plain"
                icon={Trash2}
                label="Ghi hao hụt lô"
                onClick={() => show({ kind: 'adjust', item: i, lot: l })}
              />
            </div>
          ))
        ) : (
          <p className="muted">Không còn lô hàng.</p>
        )}
        <Moves item={i} />
      </div>
    </Modal>
  );
}
