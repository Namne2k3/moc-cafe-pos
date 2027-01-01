import { period } from '#shared/contracts/period';
import type { z } from 'zod';
import { ZodValidationPipe } from '../../../common/pipes/zod-validation.pipe';

export const reportPeriodPipe = new ZodValidationPipe(period);
export type ReportPeriodDto = z.output<typeof period>;
