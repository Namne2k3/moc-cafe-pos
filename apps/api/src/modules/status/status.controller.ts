import { Controller, Get, Inject, Sse } from '@nestjs/common';
import { Public } from '../../common/decorators/access.decorator';
import { StatusService } from './status.service';

@Controller()
export class StatusController {
  constructor(@Inject(StatusService) private readonly status: StatusService) {}
  @Sse('updates') updates() {
    return this.status.updates();
  }
  @Public() @Get('health') health() {
    return this.status.health();
  }
}
