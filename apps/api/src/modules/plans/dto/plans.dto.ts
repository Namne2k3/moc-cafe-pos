import { plan, removePlanSchema } from '#shared/contracts/plans';
import type { z } from 'zod';
import { ZodValidationPipe } from '../../../common/pipes/zod-validation.pipe';

export const savePlanPipe = new ZodValidationPipe(plan);
export type SavePlanDto = z.output<typeof plan>;
export const removePlanPipe = new ZodValidationPipe(removePlanSchema);
export type RemovePlanDto = z.output<typeof removePlanSchema>;
