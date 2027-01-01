import {
  checkRoutineSchema,
  closeShiftSchema,
  entry,
  listShiftsSchema,
  openShiftSchema,
  payBillSchema,
  rule,
  saveRoutineSchema,
} from '#shared/contracts/finance';
import { period } from '#shared/contracts/period';
import type { z } from 'zod';
import { ZodValidationPipe } from '../../../common/pipes/zod-validation.pipe';

export const listShiftsPipe = new ZodValidationPipe(listShiftsSchema);
export type ListShiftsDto = z.output<typeof listShiftsSchema>;
export const openShiftPipe = new ZodValidationPipe(openShiftSchema);
export type OpenShiftDto = z.output<typeof openShiftSchema>;
export const closeShiftPipe = new ZodValidationPipe(closeShiftSchema);
export type CloseShiftDto = z.output<typeof closeShiftSchema>;
export const ledgerPipe = new ZodValidationPipe(period);
export type LedgerDto = z.output<typeof period>;
export const ledgerEntryPipe = new ZodValidationPipe(entry);
export type LedgerEntryDto = z.output<typeof entry>;
export const saveExpenseRulePipe = new ZodValidationPipe(rule);
export type SaveExpenseRuleDto = z.output<typeof rule>;
export const payBillPipe = new ZodValidationPipe(payBillSchema);
export type PayBillDto = z.output<typeof payBillSchema>;
export const saveRoutinePipe = new ZodValidationPipe(saveRoutineSchema);
export type SaveRoutineDto = z.output<typeof saveRoutineSchema>;
export const checkRoutinePipe = new ZodValidationPipe(checkRoutineSchema);
export type CheckRoutineDto = z.output<typeof checkRoutineSchema>;
