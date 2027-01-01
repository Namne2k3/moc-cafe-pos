import { useApi } from '@/shared/hooks/useApi';
import type { Range } from '@/shared/lib/format';
import { teamQueries } from '../api/team.api';

export function useTeam(range: Range) {
  return useApi(teamQueries.team(range));
}
