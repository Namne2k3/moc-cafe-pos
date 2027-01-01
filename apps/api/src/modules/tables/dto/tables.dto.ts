import { listTablesSchema, reservation, reservationStatusSchema, table } from '#shared/contracts/tables';
import type { z } from 'zod';
import { ZodValidationPipe } from '../../../common/pipes/zod-validation.pipe';

export const saveTablePipe = new ZodValidationPipe(table);
export type SaveTableDto = z.output<typeof table>;
export const listTablesPipe = new ZodValidationPipe(listTablesSchema);
export type ListTablesDto = z.output<typeof listTablesSchema>;
export const reserveTablePipe = new ZodValidationPipe(reservation);
export type ReserveTableDto = z.output<typeof reservation>;
export const reservationStatusPipe = new ZodValidationPipe(reservationStatusSchema);
export type ReservationStatusDto = z.output<typeof reservationStatusSchema>;
