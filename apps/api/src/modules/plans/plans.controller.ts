import { Body, Controller, Get, Inject, Post } from '@nestjs/common';
import { type StaffCommand } from '../../common/commands/command-context';
import { Roles } from '../../common/decorators/access.decorator';
import { StaffAction } from '../../common/decorators/command.decorator';
import { IdParam } from '../../common/decorators/id-param.decorator';
import { removePlanPipe, savePlanPipe, type RemovePlanDto, type SavePlanDto } from './dto/plans.dto';
import { PlansService } from './plans.service';

@Roles('owner', 'manager')
@Controller('reports/plans')
export class PlansController {
  constructor(@Inject(PlansService) private readonly service: PlansService) {}
  @Get()
  list() {
    return this.service.list();
  }
  @Post()
  save(@StaffAction() command: StaffCommand, @Body(savePlanPipe) body: SavePlanDto) {
    return this.service.save(command, body);
  }
  @Post(':id/remove')
  remove(
    @IdParam() pk: string,
    @StaffAction() command: StaffCommand,
    @Body(removePlanPipe) body: RemovePlanDto,
  ) {
    return this.service.remove(pk, command, body);
  }
}
