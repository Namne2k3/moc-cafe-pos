import { query } from '@/shared/api/query';
import type { Ledger } from '#shared/model';
import { periodQuery, type Range } from '@/shared/lib/format';
import type { matchTransferSchema } from '#shared/contracts/bank';
import type { entry, payBillSchema, rule } from '#shared/contracts/finance';
import { mutation } from '@/shared/api/mutation';
import type { z } from 'zod';

export const financeApi = {
  record: mutation<z.input<typeof entry>>('ledger/entry'),
  rule: mutation<z.input<typeof rule>>('ledger/rule'),
  payBill: (id: string) => mutation<z.input<typeof payBillSchema>>('ledger/bills/' + id),
  resolve: (id: string) => mutation<z.input<typeof matchTransferSchema>>('bank/' + id + '/resolve'),
};

export const financeQueries = {
  ledger: (range: Range) => query<Ledger>('ledger' + periodQuery(range)),
};
