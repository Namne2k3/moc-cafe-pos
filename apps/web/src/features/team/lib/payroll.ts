import { type Attendance, type Staff } from '#shared/model';

export function duration(m: number) {
  return Math.floor(m / 60) + ' giờ ' + Math.round(m % 60) + ' phút';
}

export type Settlement = { staff: Staff; entries: Attendance[]; wages: number; minutes: number };
