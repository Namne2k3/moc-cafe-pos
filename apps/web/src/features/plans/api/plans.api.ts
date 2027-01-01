import { query } from '@/shared/api/query';
import type { plan, removePlanSchema } from '#shared/contracts/plans';
import type { BusinessPlan } from '#shared/plan';
import { mutation } from '@/shared/api/mutation';
import type { z } from 'zod';

export const plansApi = {
  save: mutation<z.input<typeof plan>, BusinessPlan>('reports/plans'),
  remove: (id: string) => mutation<z.input<typeof removePlanSchema>>('reports/plans/' + id + '/remove'),
};

export const plansQueries = {
  plans: query<BusinessPlan[]>('reports/plans'),
};
