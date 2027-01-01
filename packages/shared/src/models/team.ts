import type { User } from './access';
import type { Method } from './finance';

export interface Staff extends User {
  pending?: boolean;
  hourly_rate: number;
  active: boolean;
}

export interface Schedule {
  id: string;
  staff_id: string;
  name: string;
  starts_at: string;
  ends_at: string;
  note: string;
  cancelled: boolean;
}

export interface Payout {
  id: string;
  number: number;
  staff_id: string;
  staff_name: string;
  period_start: string;
  period_end: string;
  minutes: number;
  wages: number;
  adjustment: number;
  total: number;
  method: Method;
  note: string;
  paid_at: string;
  actor: string;
  shifts: number;
}

export interface Attendance {
  payout_id: string | null;
  id: string;
  staff_id: string;
  name: string;
  clock_in: string;
  clock_out: string | null;
  hourly_rate: number;
  note: string;
  minutes: number;
  wages: number;
}

export type Team = {
  payouts: Payout[];
  staff: Staff[];
  schedules: Schedule[];
  attendance: Attendance[];
};
