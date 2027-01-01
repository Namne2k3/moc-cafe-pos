import { Controller, Get, Inject, Query } from '@nestjs/common';
import { Roles } from '../../common/decorators/access.decorator';
import { reportPeriodPipe, type ReportPeriodDto } from './dto/reports.dto';
import { ReportsService } from './reports.service';

@Roles('owner', 'manager')
@Controller('reports')
export class ReportsController {
  constructor(@Inject(ReportsService) private readonly service: ReportsService) {}
  @Get()
  report(@Query(reportPeriodPipe) q: ReportPeriodDto) {
    return this.service.report(q);
  }
}
