import { type User } from '#shared/model';
import { Body, Controller, Get, Inject, Post, Query } from '@nestjs/common';
import { type StaffCommand } from '../../common/commands/command-context';
import { Me, Roles } from '../../common/decorators/access.decorator';
import { StaffAction } from '../../common/decorators/command.decorator';
import { IdParam } from '../../common/decorators/id-param.decorator';
import { AdminService } from './admin.service';
import {
  auditLogPipe,
  listJobsPipe,
  shopSettingsPipe,
  type AuditLogDto,
  type ListJobsDto,
  type ShopSettingsDto,
} from './dto/admin.dto';

@Controller()
export class AdminController {
  constructor(@Inject(AdminService) private readonly service: AdminService) {}
  @Get('context')
  context(@Me() user: User) {
    return this.service.context(user);
  }
  @Roles('owner')
  @Get('settings/banks')
  banks() {
    return this.service.banks();
  }
  @Roles('owner')
  @Post('settings')
  save(@StaffAction() command: StaffCommand, @Body(shopSettingsPipe) body: ShopSettingsDto) {
    return this.service.save(command, body);
  }
  @Roles('owner', 'manager')
  @Get('jobs')
  jobs(@Query(listJobsPipe) query: ListJobsDto) {
    return this.service.jobs(query);
  }
  @Roles('owner', 'manager')
  @Post('jobs/:id/retry')
  retry(@IdParam() pk: string, @StaffAction() command: StaffCommand) {
    return this.service.retry(pk, command);
  }
  @Roles('owner', 'manager')
  @Get('audit')
  audit(@Query(auditLogPipe) query: AuditLogDto) {
    return this.service.audit(query);
  }
}
