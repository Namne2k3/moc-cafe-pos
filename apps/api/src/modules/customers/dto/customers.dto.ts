import { customer, listCustomersSchema, promo } from '#shared/contracts/customers';
import type { z } from 'zod';
import { ZodValidationPipe } from '../../../common/pipes/zod-validation.pipe';

export const listCustomersPipe = new ZodValidationPipe(listCustomersSchema);
export type ListCustomersDto = z.output<typeof listCustomersSchema>;
export const saveCustomerPipe = new ZodValidationPipe(customer);
export type SaveCustomerDto = z.output<typeof customer>;
export const savePromotionPipe = new ZodValidationPipe(promo);
export type SavePromotionDto = z.output<typeof promo>;
