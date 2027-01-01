import { tillRoles } from '#shared/model';
import { Body, Controller, Get, Inject, Post, Query } from '@nestjs/common';
import { type StaffCommand } from '../../common/commands/command-context';
import { Roles } from '../../common/decorators/access.decorator';
import { StaffAction } from '../../common/decorators/command.decorator';
import { IdParam } from '../../common/decorators/id-param.decorator';
import { CustomersService } from './customers.service';
import {
  listCustomersPipe,
  saveCustomerPipe,
  savePromotionPipe,
  type ListCustomersDto,
  type SaveCustomerDto,
  type SavePromotionDto,
} from './dto/customers.dto';

@Roles(...tillRoles)
@Controller()
export class CustomersController {
  constructor(@Inject(CustomersService) private readonly service: CustomersService) {}
  @Get('customers')
  list(@Query(listCustomersPipe) query: ListCustomersDto) {
    return this.service.list(query);
  }
  @Get('customers/:id')
  detail(@IdParam() pk: string) {
    return this.service.detail(pk);
  }
  @Post('customers')
  save(@StaffAction() command: StaffCommand, @Body(saveCustomerPipe) body: SaveCustomerDto) {
    return this.service.save(command, body);
  }
  @Get('promotions')
  promos() {
    return this.service.promos();
  }
  @Roles('owner', 'manager')
  @Post('promotions')
  promotion(@StaffAction() command: StaffCommand, @Body(savePromotionPipe) body: SavePromotionDto) {
    return this.service.promotion(command, body);
  }
}
