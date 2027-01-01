import { z } from 'zod';
import { id, name, note, quantity } from './fields';

export const product = z.object({
  id: id.optional(),
  name,
  category: z.string().trim().min(1).max(60),
  price: z.int().positive().max(10000000),
  photo: z.string().regex(/^(?:|\/photos\/(?:[1-9]|1[0-6])\.webp|\/api\/photos\/[a-f0-9-]{36})$/),
  description: note,
  active: z.boolean(),
  toppings: z
    .array(
      z.object({
        name: z.string().trim().min(1).max(45),
        extra: z.int().min(0).max(5000000),
        ingredient_id: id,
        quantity,
      }),
    )
    .max(12)
    .default([]),
  recipe: z.array(z.object({ ingredient_id: id, quantity })).max(50),
  variants: z
    .array(
      z.object({
        name: z.string().trim().min(1).max(24),
        extra: z.int().min(0).max(5000000),
        factor: z.int().min(1).max(1000),
      }),
    )
    .max(12),
});
