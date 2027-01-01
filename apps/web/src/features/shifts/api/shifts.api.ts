import { query } from '@/shared/api/query';
import type { Routine, Shift } from '#shared/model';
import type {
  checkRoutineSchema,
  closeShiftSchema,
  openShiftSchema,
  saveRoutineSchema,
} from '#shared/contracts/finance';
import { mutation } from '@/shared/api/mutation';
import type { z } from 'zod';

export const shiftsApi = {
  open: mutation<z.input<typeof openShiftSchema>>('shifts/open'),
  close: mutation<z.input<typeof closeShiftSchema>, { drafts: number; difference: number }>(
    'shifts/close',
  ),
  routine: mutation<z.input<typeof saveRoutineSchema>>('routines'),
  check: (id: string) => mutation<z.input<typeof checkRoutineSchema>>('routines/' + id + '/check'),
};

export const shiftsQueries = {
  routines: query<Routine[]>('routines'),
  shifts: (offset: number) => query<Shift[]>('shifts?offset=' + offset),
};
