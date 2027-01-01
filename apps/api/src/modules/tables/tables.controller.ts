import { Body, Controller, Get, Inject, Post, Query } from '@nestjs/common';
import { type StaffCommand } from '../../common/commands/command-context';
import { Roles } from '../../common/decorators/access.decorator';
import { StaffAction } from '../../common/decorators/command.decorator';
import { IdParam } from '../../common/decorators/id-param.decorator';
import {
  listTablesPipe,
  reservationStatusPipe,
  reserveTablePipe,
  saveTablePipe,
  type ListTablesDto,
  type ReservationStatusDto,
  type ReserveTableDto,
  type SaveTableDto,
} from './dto/tables.dto';
import { TablesService } from './tables.service';

@Roles('owner', 'manager', 'cashier', 'server')
@Controller('tables')
export class TablesController {
  constructor(@Inject(TablesService) private readonly service: TablesService) {}
  @Post('requests/:id/resolve')
  resolveRequest(@IdParam() pk: string, @StaffAction() command: StaffCommand) {
    return this.service.resolveRequest(pk, command);
  }
  @Post()
  @Roles('owner', 'manager')
  save(@StaffAction() command: StaffCommand, @Body(saveTablePipe) body: SaveTableDto) {
    return this.service.save(command, body);
  }
  @Post(':id/rotate')
  @Roles('owner', 'manager')
  rotate(@IdParam() pk: string, @StaffAction() command: StaffCommand) {
    return this.service.rotate(pk, command);
  }
  @Get('reservations')
  list(@Query(listTablesPipe) query: ListTablesDto) {
    return this.service.list(query);
  }
  @Post('reservations')
  reserve(@StaffAction() command: StaffCommand, @Body(reserveTablePipe) body: ReserveTableDto) {
    return this.service.reserve(command, body);
  }
  @Post('reservations/:id')
  status(
    @IdParam() pk: string,
    @StaffAction() command: StaffCommand,
    @Body(reservationStatusPipe) body: ReservationStatusDto,
  ) {
    return this.service.status(pk, command, body);
  }
}
