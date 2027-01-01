import { useApi } from '@/shared/hooks/useApi';
import type { Range } from '@/shared/lib/format';
import { financeQueries } from '../api/finance.api';

export function useLedger(range: Range) {
  return useApi(financeQueries.ledger(range));
}
