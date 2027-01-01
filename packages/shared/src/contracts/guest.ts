import { z } from 'zod';

export const requestServiceSchema = z.object({ kind: z.enum(['help', 'bill']) });
