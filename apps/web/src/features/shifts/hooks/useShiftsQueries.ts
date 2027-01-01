import { useApi } from '@/shared/hooks/useApi';
import { shiftsQueries } from '../api/shifts.api';

export function useRoutines() {
  return useApi(shiftsQueries.routines);
}

export function useShifts(offset: number) {
  return useApi(shiftsQueries.shifts(offset));
}
