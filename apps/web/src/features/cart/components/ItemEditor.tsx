import { displayPrice } from '#shared/domain';
import type { CartLine, Product } from '#shared/model';
import { money } from '@/shared/lib/format';
import { Button } from '@/shared/ui/Button';
import { Area } from '@/shared/ui/Fields';
import { Modal } from '@/shared/ui/Modal';
import { Steps } from '@/shared/ui/Navigation';
import { Photo } from '@/shared/ui/Photo';
import { type Close } from '@/shared/ui/types';
import { Check } from 'lucide-react';
import { useState } from 'react';

export function ItemEditor({
  item,
  line,
  onSave,
  onClose,
}: { item: Product; line?: CartLine; onSave: (v: CartLine) => void } & Close) {
  const [qty, setQty] = useState(line?.qty || 1);
  const [variant, setV] = useState(line?.variant || '');
  const [note, setNote] = useState(line?.note || '');
  const [extras, choose] = useState(
    line?.extras?.filter((x) => item.toppings?.some((t) => t.name === x && t.available !== false)) || [],
  );
  const price = displayPrice(item, { variant, extras });
  const quick = ['Ít đá', 'Không đá', 'Ít ngọt', 'Không đường', 'Để riêng đá'];
  return (
    <Modal
      size="sm"
      title={line ? 'Tùy chỉnh món' : 'Chọn món'}
      onClose={onClose}
      footer={
        <div className="row-flex w-100">
          <Steps value={qty} min={1} onValue={setQty} />
          <Button
            variant="green"
            onClick={() => {
              onSave({ product_id: item.id, variant, qty, note: note.trim(), extras });
              onClose();
            }}
          >
            {line ? 'Cập nhật' : 'Thêm'} · {money(price * qty)}
          </Button>
        </div>
      }
    >
      <div className="stack">
        <div className="inline-center">
          <Photo size={94} src={item.photo} />
          <div>
            <h2>{item.name}</h2>
            <p className="sub">{item.description}</p>
            <strong className="green-text">{money(price)}</strong>
          </div>
        </div>
        {!!item.variants.length && (
          <div className="stack tight">
            <strong>Kích cỡ</strong>
            <div className="chip-row">
              {[{ name: '', extra: 0 }, ...item.variants].map((v) => (
                <Button
                  key={v.name}
                  variant={v.name === variant ? 'tinted' : 'plain'}
                  onClick={() => setV(v.name)}
                >
                  {v.name === variant && <Check size={15} />}
                  {v.name || 'Chuẩn'}
                  {v.extra ? ' +' + money(v.extra) : ''}
                </Button>
              ))}
            </div>
          </div>
        )}
        {!!item.toppings?.length && (
          <div className="stack tight">
            <strong>Món thêm</strong>
            <div className="chip-row">
              {item.toppings.map((t) => {
                const picked = extras.includes(t.name);
                return (
                  <Button
                    key={t.name}
                    aria-pressed={picked}
                    variant={picked ? 'tinted' : 'plain'}
                    disabled={t.available === false}
                    onClick={() =>
                      choose(picked ? extras.filter((x) => x !== t.name) : [...extras, t.name].sort())
                    }
                  >
                    {picked && <Check size={15} />}
                    {t.name}
                    {t.available === false ? ' · Hết' : t.extra ? ' +' + money(t.extra) : ''}
                  </Button>
                );
              })}
            </div>
          </div>
        )}
        <Area
          label="Ghi chú cho quầy"
          placeholder="Ví dụ, bớt ngọt…"
          maxLength={180}
          value={note}
          onValue={setNote}
        />
        <div className="chip-row">
          {quick.map((q) => (
            <Button
              key={q}
              size="sm"
              variant={note.split(', ').includes(q) ? 'tinted' : 'light'}
              onClick={() => {
                const tags = note.split(', ').filter(Boolean);
                setNote(
                  (tags.includes(q) ? tags.filter((t) => t !== q) : [...tags, q])
                    .join(', ')
                    .slice(0, 180),
                );
              }}
            >
              {q}
            </Button>
          ))}
        </div>
      </div>
    </Modal>
  );
}
