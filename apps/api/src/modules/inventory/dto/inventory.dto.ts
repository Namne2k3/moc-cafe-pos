import {
  adjustment,
  ingredient,
  processPurchaseSchema,
  purchase,
  stockMovementsSchema,
  supplier,
} from '#shared/contracts/inventory';
import type { z } from 'zod';
import { ZodValidationPipe } from '../../../common/pipes/zod-validation.pipe';

export const stockMovementsPipe = new ZodValidationPipe(stockMovementsSchema);
export type StockMovementsDto = z.output<typeof stockMovementsSchema>;
export const saveSupplierPipe = new ZodValidationPipe(supplier);
export type SaveSupplierDto = z.output<typeof supplier>;
export const saveIngredientPipe = new ZodValidationPipe(ingredient);
export type SaveIngredientDto = z.output<typeof ingredient>;
export const adjustStockPipe = new ZodValidationPipe(adjustment);
export type AdjustStockDto = z.output<typeof adjustment>;
export const savePurchasePipe = new ZodValidationPipe(purchase);
export type SavePurchaseDto = z.output<typeof purchase>;
export const processPurchasePipe = new ZodValidationPipe(processPurchaseSchema);
export type ProcessPurchaseDto = z.output<typeof processPurchaseSchema>;
