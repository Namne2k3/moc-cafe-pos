import { product } from '#shared/contracts/catalog';
import type { z } from 'zod';
import { ZodValidationPipe } from '../../../common/pipes/zod-validation.pipe';

export const saveProductPipe = new ZodValidationPipe(product);
export type SaveProductDto = z.output<typeof product>;
