import { addDays, span } from '#shared/domain';
import type { Report } from '#shared/model';
import { Inject, Injectable } from '@nestjs/common';
import { type ReportPeriodDto } from './dto/reports.dto';
import { ReportsRepository } from './reports.repository';
@Injectable()
export class ReportsService {
  constructor(@Inject(ReportsRepository) private readonly repository: ReportsRepository) {}
  async report(q: ReportPeriodDto): Promise<Report> {
    const { start, end } = q;
    const length = span(start, end);
    const previous_start = addDays(start, -length),
      previous_end = addDays(start, -1);
    return this.repository.snapshot(q, previous_start, previous_end, length);
  }
}
