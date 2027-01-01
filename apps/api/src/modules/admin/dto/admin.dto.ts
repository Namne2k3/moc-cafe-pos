import { auditLogSchema, listJobsSchema, settings } from '#shared/contracts/admin';
import type { z } from 'zod';
import { ZodValidationPipe } from '../../../common/pipes/zod-validation.pipe';

export const shopSettingsPipe = new ZodValidationPipe(settings);
export type ShopSettingsDto = z.output<typeof settings>;
export const listJobsPipe = new ZodValidationPipe(listJobsSchema);
export type ListJobsDto = z.output<typeof listJobsSchema>;
export const auditLogPipe = new ZodValidationPipe(auditLogSchema);
export type AuditLogDto = z.output<typeof auditLogSchema>;
