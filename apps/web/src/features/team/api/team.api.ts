import { query } from '@/shared/api/query';
import type { Team } from '#shared/model';
import { periodQuery, type Range } from '@/shared/lib/format';
import type { payRequest } from '#shared/contracts/payroll';
import type { clockSchema, correction, person, slot } from '#shared/contracts/team';
import { mutation } from '@/shared/api/mutation';
import type { z } from 'zod';

export const teamApi = {
  staff: mutation<z.input<typeof person>, { id: string }>('team/staff'),
  attendance: mutation<z.input<typeof correction>>('team/attendance'),
  schedule: mutation<z.input<typeof slot>>('team/schedule'),
  clock: mutation<z.input<typeof clockSchema>>('team/clock'),
  payout: mutation<z.input<typeof payRequest>>('team/payout'),
};

export const teamQueries = {
  team: (range: Range) => query<Team>('team' + periodQuery(range)),
};
