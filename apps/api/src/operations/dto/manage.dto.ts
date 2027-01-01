import { z } from 'zod';
import { localDomainSchema } from '../local-domain';

export const manageSchema = z.strictObject({
  action: z.enum(['init', 'enter', 'migrate', 'exit', 'config', 'inspect', 'renew-invite', 'domain']),
  siteId: z.uuid(),
  domain: z
    .strictObject({ previous: localDomainSchema.nullable(), next: localDomainSchema.nullable() })
    .optional(),
  placementId: z.uuid(),
  generation: z.number().int().positive(),
  jobId: z.uuid(),
  fence: z.number().int().positive(),
  specRev: z.number().int().positive(),
  name: z.string().trim().min(1).max(90).optional(),
  invite: z
    .string()
    .regex(/^[A-Za-z0-9_-]{43}$/)
    .optional(),
  plan: z
    .string()
    .regex(/^[A-Z0-9_-]{2,32}$/)
    .optional(),
  validUntil: z.iso.datetime().optional(),
});

export type ManageDto = z.output<typeof manageSchema>;
