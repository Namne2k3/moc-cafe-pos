import { tillRoles, type User } from '#shared/model';
import { Body, Controller, Get, Inject, Post, Query } from '@nestjs/common';
import { type StaffCommand } from '../../common/commands/command-context';
import { Me, Roles } from '../../common/decorators/access.decorator';
import { StaffAction } from '../../common/decorators/command.decorator';
import { IdParam } from '../../common/decorators/id-param.decorator';
import {
  checkRoutinePipe,
  closeShiftPipe,
  ledgerEntryPipe,
  ledgerPipe,
  listShiftsPipe,
  openShiftPipe,
  payBillPipe,
  saveExpenseRulePipe,
  saveRoutinePipe,
  type CheckRoutineDto,
  type CloseShiftDto,
  type LedgerDto,
  type LedgerEntryDto,
  type ListShiftsDto,
  type OpenShiftDto,
  type PayBillDto,
  type SaveExpenseRuleDto,
  type SaveRoutineDto,
} from './dto/finance.dto';
import { FinanceService } from './finance.service';

@Controller()
export class FinanceController {
  constructor(@Inject(FinanceService) private readonly service: FinanceService) {}
  @Get('shifts')
  @Roles(...tillRoles)
  shifts(@Query(listShiftsPipe) query: ListShiftsDto) {
    return this.service.shifts(query);
  }
  @Roles(...tillRoles)
  @Post('shifts/open')
  open(@StaffAction() command: StaffCommand, @Body(openShiftPipe) body: OpenShiftDto) {
    return this.service.open(command, body);
  }
  @Roles(...tillRoles)
  @Post('shifts/close')
  close(@StaffAction() command: StaffCommand, @Body(closeShiftPipe) body: CloseShiftDto) {
    return this.service.close(command, body);
  }
  @Get('ledger')
  @Roles(...tillRoles)
  ledger(@Me() user: User, @Query(ledgerPipe) q: LedgerDto) {
    return this.service.ledger(user, q);
  }
  @Roles(...tillRoles)
  @Post('ledger/entry')
  entry(@StaffAction() command: StaffCommand, @Body(ledgerEntryPipe) body: LedgerEntryDto) {
    return this.service.entry(command, body);
  }
  @Roles('owner', 'manager')
  @Post('ledger/rule')
  saveRule(@StaffAction() command: StaffCommand, @Body(saveExpenseRulePipe) body: SaveExpenseRuleDto) {
    return this.service.saveRule(command, body);
  }
  @Roles('owner', 'manager')
  @Post('ledger/bills/:id')
  pay(@IdParam() pk: string, @StaffAction() command: StaffCommand, @Body(payBillPipe) body: PayBillDto) {
    return this.service.pay(pk, command, body);
  }
  @Get('routines')
  tasks() {
    return this.service.tasks();
  }
  @Roles('owner', 'manager')
  @Post('routines')
  routine(@StaffAction() command: StaffCommand, @Body(saveRoutinePipe) body: SaveRoutineDto) {
    return this.service.routine(command, body);
  }
  @Post('routines/:id/check')
  check(
    @IdParam() pk: string,
    @StaffAction() command: StaffCommand,
    @Body(checkRoutinePipe) body: CheckRoutineDto,
  ) {
    return this.service.check(pk, command, body);
  }
}
