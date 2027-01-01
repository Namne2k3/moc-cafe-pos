import { posOrder, settlement } from '#shared/contracts/checkout';
import {
  advanceOrderSchema,
  cancelOrderSchema,
  listQuery,
  moveOrderSchema,
  storeBuyerSchema,
} from '#shared/contracts/orders';
import type { z } from 'zod';
import { ZodValidationPipe } from '../../../common/pipes/zod-validation.pipe';

export const listOrdersPipe = new ZodValidationPipe(listQuery);
export type ListOrdersDto = z.output<typeof listQuery>;
export const storeBuyerPipe = new ZodValidationPipe(storeBuyerSchema);
export type StoreBuyerDto = z.output<typeof storeBuyerSchema>;
export const createOrderPipe = new ZodValidationPipe(posOrder);
export type CreateOrderDto = z.output<typeof posOrder>;
export const settleOrderPipe = new ZodValidationPipe(settlement);
export type SettleOrderDto = z.output<typeof settlement>;
export const advanceOrderPipe = new ZodValidationPipe(advanceOrderSchema);
export type AdvanceOrderDto = z.output<typeof advanceOrderSchema>;
export const cancelOrderPipe = new ZodValidationPipe(cancelOrderSchema);
export type CancelOrderDto = z.output<typeof cancelOrderSchema>;
export const moveOrderPipe = new ZodValidationPipe(moveOrderSchema);
export type MoveOrderDto = z.output<typeof moveOrderSchema>;
