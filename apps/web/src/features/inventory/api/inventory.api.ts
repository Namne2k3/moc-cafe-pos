import { query } from '@/shared/api/query';
import type { Inventory, StockMove } from '#shared/model';
import type {
  adjustment,
  ingredient,
  processPurchaseSchema,
  purchase,
  supplier,
} from '#shared/contracts/inventory';
import { mutation } from '@/shared/api/mutation';
import type { z } from 'zod';

export const inventoryApi = {
  supplier: mutation<z.input<typeof supplier>>('inventory/supplier'),
  ingredient: mutation<z.input<typeof ingredient>>('inventory/ingredient'),
  adjust: mutation<z.input<typeof adjustment>>('inventory/adjust'),
  purchase: mutation<z.input<typeof purchase>>('inventory/purchase'),
  process: (id: string) => mutation<z.input<typeof processPurchaseSchema>>('inventory/purchase/' + id),
};

export const inventoryQueries = {
  inventory: query<Inventory>('inventory'),
  movements: (ingredientId: string | undefined, kind: string, before?: number) =>
    query<StockMove[]>(
      'inventory/moves?' +
        (ingredientId ? 'ingredient_id=' + ingredientId + '&' : '') +
        (kind ? 'kind=' + kind + '&' : '') +
        (before === undefined ? '' : 'before=' + before),
    ),
};
