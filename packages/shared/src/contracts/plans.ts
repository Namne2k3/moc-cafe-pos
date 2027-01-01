import { z } from 'zod';
import { planLimits as limits } from '../plan';
import { id, name } from './fields';

const number = (max: number, min = 0) => z.int().min(min).max(max);
const inputs = z
  .object({
    days: number(limits.days, 1),
    orders_per_day: number(limits.orders_per_day),
    average_bill: number(limits.average_bill, 1),
    average_cost: number(limits.average_cost),
    other_per_order: number(limits.other_per_order),
    rent: number(limits.rent),
    wages: number(limits.wages),
    other_fixed: number(limits.other_fixed),
    investment: number(limits.investment),
  })
  .strict();
const version = z.int().positive();
export const plan = z
  .object({ id: id.optional(), version: version.optional(), name, inputs })
  .refine((p) => !!p.id === !!p.version, 'Cần tải lại phương án.');
export const removePlanSchema = z.object({ version });
