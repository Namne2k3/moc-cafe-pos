import { useApi } from '@/shared/hooks/useApi';
import { inventoryQueries } from '../api/inventory.api';

export function useInventory() {
  return useApi(inventoryQueries.inventory);
}

export function useMovements(ingredientId: string | undefined, kind: string, before?: number) {
  return useApi(inventoryQueries.movements(ingredientId, kind, before));
}
