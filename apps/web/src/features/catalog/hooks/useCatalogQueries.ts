import { useApi } from '@/shared/hooks/useApi';
import { catalogQueries } from '../api/catalog.api';

export function useCatalog(enabled = true) {
  return useApi(catalogQueries.catalog, { enabled });
}
