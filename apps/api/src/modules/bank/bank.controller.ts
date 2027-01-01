import {
  Body,
  Controller,
  HttpCode,
  Inject,
  Param,
  Post,
  Req,
  type RawBodyRequest,
} from '@nestjs/common';
import type { Request } from 'express';
import { type StaffCommand } from '../../common/commands/command-context';
import { Public, Roles } from '../../common/decorators/access.decorator';
import { StaffAction } from '../../common/decorators/command.decorator';
import { BankService } from './bank.service';
import { matchTransferPipe, type MatchTransferDto } from './dto/bank.dto';

@Controller()
export class BankController {
  constructor(@Inject(BankService) private readonly service: BankService) {}
  @Public()
  @Post('webhooks/sepay')
  @HttpCode(200)
  incoming(@Req() req: RawBodyRequest<Request>, @Body() body: unknown) {
    return this.service.incoming(
      {
        timestamp: req.get('X-SePay-Timestamp') || '',
        signature: req.get('X-SePay-Signature') || '',
        rawBody: req.rawBody,
      },
      body,
    );
  }
  @Roles('owner', 'manager')
  @Post('bank/:id/resolve')
  resolve(
    @Param('id') pk: string,
    @Body(matchTransferPipe) body: MatchTransferDto,
    @StaffAction() command: StaffCommand,
  ) {
    return this.service.resolve(pk, body, command);
  }
}
