import { type Ingredient, type Need, type Product, type Topping, type Variant } from '#shared/model';
import { catalogApi, uploadProductImage } from '@/features/catalog/api/catalog.api';
import { messageFor } from '@/shared/api/error';
import { useAction } from '@/shared/hooks/useAction';
import { notify } from '@/shared/lib/notify';
import { Area, CheckBox, Input, NumberField } from '@/shared/ui/Fields';
import { Form, FormActions } from '@/shared/ui/Form';
import { Modal } from '@/shared/ui/Modal';
import { Photo } from '@/shared/ui/Photo';
import { type Close } from '@/shared/ui/types';
import { Camera } from 'lucide-react';
import { useRef, useState } from 'react';
import { type NewProduct, blank } from '../lib/product-draft';
import { ImagePicker } from './ImagePicker';
import { RecipeEditor } from './RecipeEditor';
import { ToppingEditor } from './ToppingEditor';
import { VariantEditor } from './VariantEditor';

export function ProductForm({
  product: p,
  groups,
  ingredients,
  onClose,
}: { product?: Product; groups: string[]; ingredients: Ingredient[] } & Close) {
  const [form, set] = useState<NewProduct>(
    p
      ? {
          name: p.name,
          price: p.price,
          category: p.category,
          description: p.description,
          active: p.active,
          photo: p.photo,
        }
      : blank,
  );
  const [recipe, change] = useState<Need[]>(p?.recipe || []);
  const [toppings, setToppings] = useState<Topping[]>(p?.toppings || []);
  const [variants, setV] = useState<Variant[]>(p?.variants || []);
  const [uploading, upload] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const { run, busy } = useAction();
  const [pick, open] = useState(false);
  const ingredient = (id: string) => ingredients.find((i) => i.id === id);
  const estimated = Math.round(
    recipe.reduce((sum, r) => sum + r.quantity * (ingredient(r.ingredient_id)?.unit_cost || 0), 0),
  );
  async function submit() {
    if (
      !toppings.every(
        (t): t is Topping & { ingredient_id: string; quantity: number } =>
          !!t.ingredient_id && t.quantity != null && t.quantity > 0,
      )
    )
      return notify('Chọn nguyên liệu và nhập lượng cho từng món thêm.', 'error');
    if (
      await run(
        catalogApi.product,
        { ...form, id: p?.id, recipe, variants, toppings },
        'Đã lưu ' + form.name,
      )
    )
      onClose();
  }
  async function setImage(file?: File) {
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) return notify('Ảnh cần nhỏ hơn 5 MB.', 'error');
    const body = new FormData();
    body.set('photo', file);
    upload(true);
    try {
      const { photo } = await uploadProductImage(body);
      set((prev) => ({ ...prev, photo }));
    } catch (e) {
      notify(messageFor(e), 'error');
    } finally {
      upload(false);
    }
  }
  const adjustRow = (index: number, d: Partial<Need>) =>
    change(recipe.map((r, i) => (i === index ? { ...r, ...d } : r)));
  const adjustTopping = (index: number, d: Partial<Topping>) =>
    setToppings(toppings.map((r, i) => (i === index ? { ...r, ...d } : r)));
  const adjustVariant = (index: number, d: Partial<Variant>) =>
    setV(variants.map((r, i) => (i === index ? { ...r, ...d } : r)));
  return (
    <Modal size="lg" title={p ? 'Chỉnh sửa món' : 'Thêm món mới'} onClose={onClose}>
      <Form submit={submit}>
        <div className="dish-info">
          <button
            type="button"
            className="select-photo"
            aria-label="Chọn ảnh món"
            onClick={() => open(true)}
          >
            <Photo size={110} src={form.photo} />
            <span>
              <Camera size={16} /> Chọn ảnh
            </span>
          </button>
          <div className="stack grow">
            <Input
              label="Tên món"
              value={form.name}
              required
              maxLength={100}
              autoFocus
              onValue={(name) => set({ ...form, name })}
            />
            <div className="grid2">
              <Input
                label="Nhóm món"
                list="groups"
                required
                maxLength={60}
                value={form.category}
                onValue={(category) => set({ ...form, category })}
              />
              <datalist id="groups">
                {groups.map((g) => (
                  <option key={g} value={g} />
                ))}
              </datalist>
              <NumberField
                label="Giá bán (₫)"
                min={1}
                max={10000000}
                value={form.price}
                onValue={(price) => set({ ...form, price })}
              />
            </div>
          </div>
        </div>
        <Area
          label="Mô tả trên thực đơn"
          placeholder="Thành phần, hương vị, lưu ý dị ứng…"
          value={form.description}
          maxLength={500}
          onValue={(description) => set({ ...form, description })}
        />
        <CheckBox checked={form.active} onValue={(active) => set({ ...form, active })}>
          Đang bán tại quầy và trên QR
        </CheckBox>
        <hr />
        <VariantEditor variants={variants} setV={setV} adjustVariant={adjustVariant} />
        <hr />
        <RecipeEditor
          estimated={estimated}
          ingredients={ingredients}
          recipe={recipe}
          change={change}
          adjustRow={adjustRow}
          ingredient={ingredient}
        />
        <hr />
        <ToppingEditor
          ingredients={ingredients}
          toppings={toppings}
          setToppings={setToppings}
          adjustTopping={adjustTopping}
          ingredient={ingredient}
        />
        <FormActions onClose={onClose} label="Lưu món" busy={busy || uploading} />
      </Form>
      {pick && (
        <ImagePicker
          open={open}
          fileRef={fileRef}
          setImage={setImage}
          uploading={uploading}
          set={set}
          form={form}
        />
      )}
    </Modal>
  );
}
