import { query } from '@/shared/api/query';
import type { Catalog } from '#shared/model';
import type { product } from '#shared/contracts/catalog';
import { post } from '@/shared/api/http';
import { mutation } from '@/shared/api/mutation';
import type { z } from 'zod';

export const catalogApi = {
  product: mutation<z.input<typeof product>>('catalog/product'),
  starter: mutation<Record<string, never>>('catalog/starter'),
};
export function uploadProductImage(body: FormData) {
  return post<{ photo: string }>('photos', body);
}

export const catalogQueries = {
  catalog: query<Catalog>('catalog'),
};
