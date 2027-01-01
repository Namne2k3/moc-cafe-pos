import { payRequest } from '#shared/contracts/payroll';
import { period } from '#shared/contracts/period';
import { clockSchema, correction, person, slot } from '#shared/contracts/team';
import type { z } from 'zod';
import { ZodValidationPipe } from '../../../common/pipes/zod-validation.pipe';

export const teamPeriodPipe = new ZodValidationPipe(period);
export type TeamPeriodDto = z.output<typeof period>;
export const payrollPipe = new ZodValidationPipe(payRequest);
export type PayrollDto = z.output<typeof payRequest>;
export const saveStaffPipe = new ZodValidationPipe(person);
export type SaveStaffDto = z.output<typeof person>;
export const schedulePipe = new ZodValidationPipe(slot);
export type ScheduleDto = z.output<typeof slot>;
export const clockPipe = new ZodValidationPipe(clockSchema);
export type ClockDto = z.output<typeof clockSchema>;
export const correctAttendancePipe = new ZodValidationPipe(correction);
export type CorrectAttendanceDto = z.output<typeof correction>;
