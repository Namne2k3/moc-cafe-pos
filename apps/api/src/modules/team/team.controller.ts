import { type User } from '#shared/model';
import { Body, Controller, Get, Inject, Post, Query } from '@nestjs/common';
import { type StaffCommand } from '../../common/commands/command-context';
import { Me, Roles } from '../../common/decorators/access.decorator';
import { StaffAction } from '../../common/decorators/command.decorator';
import {
  clockPipe,
  correctAttendancePipe,
  payrollPipe,
  saveStaffPipe,
  schedulePipe,
  teamPeriodPipe,
  type ClockDto,
  type CorrectAttendanceDto,
  type PayrollDto,
  type SaveStaffDto,
  type ScheduleDto,
  type TeamPeriodDto,
} from './dto/team.dto';
import { TeamService } from './team.service';

@Controller('team')
export class TeamController {
  constructor(@Inject(TeamService) private readonly service: TeamService) {}
  @Get()
  team(@Me() user: User, @Query(teamPeriodPipe) query: TeamPeriodDto) {
    return this.service.team(user, query);
  }
  @Roles('owner')
  @Post('payout')
  payout(@StaffAction() command: StaffCommand, @Body(payrollPipe) body: PayrollDto) {
    return this.service.payout(command, body);
  }
  @Roles('owner')
  @Post('staff')
  staff(@StaffAction() command: StaffCommand, @Body(saveStaffPipe) body: SaveStaffDto) {
    return this.service.staff(command, body);
  }
  @Roles('owner', 'manager')
  @Post('schedule')
  schedule(@StaffAction() command: StaffCommand, @Body(schedulePipe) body: ScheduleDto) {
    return this.service.schedule(command, body);
  }
  @Post('clock')
  clock(@StaffAction() command: StaffCommand, @Body(clockPipe) body: ClockDto) {
    return this.service.clock(command, body);
  }
  @Roles('owner', 'manager')
  @Post('attendance')
  adjust(@StaffAction() command: StaffCommand, @Body(correctAttendancePipe) body: CorrectAttendanceDto) {
    return this.service.adjust(command, body);
  }
}
