import { event, matchTransferSchema } from '#shared/contracts/bank';
import type { z } from 'zod';
import { ZodValidationPipe } from '../../../common/pipes/zod-validation.pipe';

export const matchTransferPipe = new ZodValidationPipe(matchTransferSchema);
export type MatchTransferDto = z.output<typeof matchTransferSchema>;
export type SePayEventDto = z.output<typeof event>;
