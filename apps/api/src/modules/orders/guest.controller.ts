import { Body, Controller, Get, Inject, Ip, Param, Post } from '@nestjs/common';
import { type CommandContext } from '../../common/commands/command-context';
import { Public } from '../../common/decorators/access.decorator';
import { GuestAction } from '../../common/decorators/command.decorator';
import { GuestService } from './guest.service';

@Public()
@Controller('guest')
export class GuestController {
  constructor(@Inject(GuestService) private readonly service: GuestService) {}
  @Get('menu/:token')
  menu(@Param('token') token: string, @Ip() ip: string | undefined) {
    return this.service.menu(token, ip);
  }
  @Post('menu/:token')
  create(@Param('token') token: string, @GuestAction() command: CommandContext, @Body() body: unknown) {
    return this.service.create(token, command, body);
  }
  @Post('status/:token/request')
  requestService(
    @Param('token') token: string,
    @GuestAction() command: CommandContext,
    @Body() body: unknown,
  ) {
    return this.service.requestService(token, command, body);
  }
  @Get('status/:token')
  status(@Param('token') token: string, @Ip() ip: string | undefined) {
    return this.service.status(token, ip);
  }
}
