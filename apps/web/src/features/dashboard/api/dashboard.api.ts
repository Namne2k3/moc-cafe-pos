import { query } from '@/shared/api/query';
import type { Report } from '#shared/model';
import { periodQuery, type Range } from '@/shared/lib/format';

export const dashboardQueries = {
  report: (range: Range) => query<Report>('reports' + periodQuery(range)),
};
