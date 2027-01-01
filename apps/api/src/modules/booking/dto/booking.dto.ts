import { request } from '#shared/contracts/booking';
import type { z } from 'zod';

export type BookingRequestDto = z.output<typeof request>;
