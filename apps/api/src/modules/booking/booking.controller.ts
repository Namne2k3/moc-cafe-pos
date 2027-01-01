import { Body, Controller, Get, Inject, Ip, Param, Post, Query } from '@nestjs/common';
import { type CommandContext } from '../../common/commands/command-context';
import { Public } from '../../common/decorators/access.decorator';
import { GuestAction } from '../../common/decorators/command.decorator';
import { BookingService } from './booking.service';

@Public()
@Controller('booking')
export class BookingController {
  constructor(@Inject(BookingService) private readonly service: BookingService) {}
  @Get()
  slots(@Ip() ip: string | undefined, @Query() query: unknown) {
    return this.service.slots(ip, query);
  }
  @Post()
  create(@GuestAction() command: CommandContext, @Body() body: unknown) {
    return this.service.create(command, body);
  }
  @Get(':token')
  detail(@Ip() ip: string | undefined, @Param('token') token: string) {
    return this.service.detail(ip, token);
  }
  @Post(':token/cancel')
  cancel(@GuestAction() command: CommandContext, @Param('token') token: string) {
    return this.service.cancel(command, token);
  }
}
