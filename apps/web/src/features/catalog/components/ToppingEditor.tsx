import { type Ingredient, type Topping } from '#shared/model';
import { Button, IconButton } from '@/shared/ui/Button';
import { Input, NumberField, Select } from '@/shared/ui/Fields';
import { Plus, Trash2 } from 'lucide-react';

type Props = {
  ingredients: Ingredient[];
  toppings: Topping[];
  setToppings: (value: Topping[]) => void;
  adjustTopping: (index: number, d: Partial<Topping>) => void;
  ingredient: (id: string) => Ingredient | undefined;
};

export function ToppingEditor({ ingredients, toppings, setToppings, adjustTopping, ingredient }: Props) {
  return (
    <>
      <div className="row-flex">
        <div>
          <h3>Món thêm</h3>
          <div className="sub">Mỗi lựa chọn có giá và lượng trừ kho riêng, không đổi theo kích cỡ.</div>
        </div>
        <Button
          size="sm"
          icon={Plus}
          disabled={!ingredients.some((i) => i.active) || toppings.length >= 12}
          onClick={() =>
            setToppings([...toppings, { name: '', extra: 5000, ingredient_id: '', quantity: 1 }])
          }
        >
          Thêm tùy chọn
        </Button>
      </div>
      {toppings.map((t, i) => (
        <div className="purchase-line" key={i}>
          <div className="row-flex">
            <Input
              label="Tên món thêm"
              required
              maxLength={45}
              placeholder="Thêm cà phê"
              value={t.name}
              onValue={(name) => adjustTopping(i, { name })}
            />
            <IconButton
              icon={Trash2}
              label="Bỏ món thêm"
              onClick={() => setToppings(toppings.filter((_, idx) => i !== idx))}
            />
          </div>
          <div className="grid3">
            <NumberField
              label="Giá thêm (₫)"
              value={t.extra}
              max={5000000}
              onValue={(extra) => adjustTopping(i, { extra })}
            />
            <Select
              label="Nguyên liệu thêm"
              required
              value={t.ingredient_id || ''}
              onValue={(ingredient_id) => adjustTopping(i, { ingredient_id })}
            >
              <option value="">Chọn nguyên liệu</option>
              {ingredients
                .filter((a) => a.active || a.id === t.ingredient_id)
                .map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name}
                  </option>
                ))}
            </Select>
            <NumberField
              label={'Lượng thêm · ' + (ingredient(t.ingredient_id || '')?.unit || 'đơn vị')}
              decimal
              min={0.001}
              value={t.quantity || 0}
              onValue={(quantity) => adjustTopping(i, { quantity })}
            />
          </div>
        </div>
      ))}
    </>
  );
}
