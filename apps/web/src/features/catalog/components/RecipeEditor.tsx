import { type Ingredient, type Need } from '#shared/model';
import { money } from '@/shared/lib/format';
import { Button, IconButton } from '@/shared/ui/Button';
import { Banner } from '@/shared/ui/Feedback';
import { NumberField, Select } from '@/shared/ui/Fields';
import { Plus, Trash2 } from 'lucide-react';

type Props = {
  estimated: number;
  ingredients: Ingredient[];
  recipe: Need[];
  change: (value: Need[]) => void;
  adjustRow: (index: number, d: Partial<Need>) => void;
  ingredient: (id: string) => Ingredient | undefined;
};

export function RecipeEditor({ estimated, ingredients, recipe, change, adjustRow, ingredient }: Props) {
  return (
    <>
      <div className="row-flex">
        <div>
          <h3>Công thức cho 1 phần</h3>
          <div className="sub">Giá vốn hiện tại khoảng {money(estimated)}</div>
        </div>
        <Button
          size="sm"
          icon={Plus}
          disabled={!ingredients.some((i) => i.active) || recipe.length >= 50}
          onClick={() => change([...recipe, { ingredient_id: '', quantity: 1 }])}
        >
          Nguyên liệu
        </Button>
      </div>
      {!recipe.length && (
        <Banner>
          Món chưa có công thức sẽ không trừ kho tự động.{' '}
          {ingredients.length ? '' : 'Thêm nguyên liệu trong Kho hàng trước.'}
        </Banner>
      )}
      {recipe.map((r, i) => (
        <div key={i} className="edit-grid recipe">
          <Select
            label="Nguyên liệu"
            required
            value={r.ingredient_id}
            onValue={(ingredient_id) => adjustRow(i, { ingredient_id })}
          >
            <option value="">Chọn nguyên liệu</option>
            {ingredients
              .filter((item) => item.active || item.id === r.ingredient_id)
              .map((item) => (
                <option
                  key={item.id}
                  value={item.id}
                  disabled={recipe.some((other, j) => j !== i && other.ingredient_id === item.id)}
                >
                  {item.name}
                </option>
              ))}
          </Select>
          <NumberField
            label={'Lượng · ' + (ingredient(r.ingredient_id)?.unit || 'đơn vị')}
            decimal
            min={0.001}
            value={r.quantity}
            onValue={(quantity) => adjustRow(i, { quantity })}
          />
          <IconButton
            icon={Trash2}
            label="Bỏ nguyên liệu"
            onClick={() => change(recipe.filter((_, idx) => i !== idx))}
          />
        </div>
      ))}
    </>
  );
}
