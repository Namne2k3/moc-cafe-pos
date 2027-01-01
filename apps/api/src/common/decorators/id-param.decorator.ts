import { Param } from '@nestjs/common';
import { ZodValidationPipe } from '../pipes/zod-validation.pipe';
import { id } from '#shared/contracts/fields';

export const IdParam = () => Param('id', new ZodValidationPipe(id));
