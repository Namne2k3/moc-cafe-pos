import { query } from '@/shared/api/query';
import type { Audit, Job } from '#shared/model';
import type { settings } from '#shared/contracts/admin';
import { mutation } from '@/shared/api/mutation';
import type { z } from 'zod';

export const settingsApi = {
  save: mutation<z.input<typeof settings>>('settings'),
  retry: (id: string) => mutation<Record<string, never>>('jobs/' + id + '/retry'),
};

export const settingsQueries = {
  banks: query<{ bin: string; name: string }[]>('settings/banks'),
  jobs: (offset: number, errors: boolean) =>
    query<Job[]>('jobs?offset=' + offset + '&error=' + (errors ? 'yes' : 'no')),
  audit: (q: string, before?: number) =>
    query<Audit[]>(
      'audit?q=' + encodeURIComponent(q) + (before === undefined ? '' : '&before=' + before),
    ),
};
