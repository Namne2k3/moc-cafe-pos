import { z } from 'zod';
import { span } from '../domain';
import { day } from './fields';

export const period = z
  .object({ start: day, end: day })
  .refine((q) => span(q.start, q.end) > 0 && span(q.start, q.end) <= 366, 'Chọn khoảng 1 đến 366 ngày.');
