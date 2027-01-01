import { salesRoles, tillRoles, type User } from '#shared/model';
import { Body, Controller, Get, Inject, Post, Query, Res } from '@nestjs/common';
import type { Response } from 'express';
import { type StaffCommand } from '../../common/commands/command-context';
import { Me, Roles } from '../../common/decorators/access.decorator';
import { StaffAction } from '../../common/decorators/command.decorator';
import { IdParam } from '../../common/decorators/id-param.decorator';
import {
  advanceOrderPipe,
  cancelOrderPipe,
  createOrderPipe,
  listOrdersPipe,
  moveOrderPipe,
  settleOrderPipe,
  storeBuyerPipe,
  type AdvanceOrderDto,
  type CancelOrderDto,
  type CreateOrderDto,
  type ListOrdersDto,
  type MoveOrderDto,
  type SettleOrderDto,
  type StoreBuyerDto,
} from './dto/orders.dto';
import { OrdersService } from './orders.service';

@Controller('orders')
export class OrdersController {
  constructor(@Inject(OrdersService) private readonly service: OrdersService) {}
  @Get()
  list(@Me() user: User, @Query(listOrdersPipe) query: ListOrdersDto) {
    return this.service.list(user, query);
  }
  @Get(':id')
  detail(@Me() user: User, @IdParam() pk: string) {
    return this.service.detail(user, pk);
  }
  @Roles(...tillRoles)
  @Get(':id/receipt.pdf')
  async receipt(@IdParam() pk: string, @Me() user: User, @Res() res: Response) {
    const { pdf, number } = await this.service.receipt(pk, user);
    res
      .type('application/pdf')
      .attachment('phieu-' + number + '.pdf')
      .send(pdf);
  }
  @Roles(...tillRoles)
  @Post(':id/buyer')
  storeBuyer(
    @IdParam() pk: string,
    @StaffAction() command: StaffCommand,
    @Body(storeBuyerPipe) body: StoreBuyerDto,
  ) {
    return this.service.storeBuyer(pk, command, body);
  }
  @Roles(...salesRoles)
  @Post()
  create(@StaffAction() command: StaffCommand, @Body(createOrderPipe) body: CreateOrderDto) {
    return this.service.create(command, body);
  }
  @Roles(...tillRoles)
  @Post('pay')
  pay(@StaffAction() command: StaffCommand, @Body(settleOrderPipe) body: SettleOrderDto) {
    return this.service.pay(command, body);
  }
  @Post(':id/state')
  advance(
    @IdParam() pk: string,
    @StaffAction() command: StaffCommand,
    @Body(advanceOrderPipe) body: AdvanceOrderDto,
  ) {
    return this.service.advance(pk, command, body);
  }
  @Roles(...salesRoles)
  @Post(':id/cancel')
  cancel(
    @IdParam() pk: string,
    @StaffAction() command: StaffCommand,
    @Body(cancelOrderPipe) body: CancelOrderDto,
  ) {
    return this.service.cancel(pk, command, body);
  }
  @Roles(...salesRoles)
  @Post(':id/move')
  move(
    @IdParam() pk: string,
    @StaffAction() command: StaffCommand,
    @Body(moveOrderPipe) body: MoveOrderDto,
  ) {
    return this.service.move(pk, command, body);
  }
}
