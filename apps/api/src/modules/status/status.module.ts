import { Module } from '@nestjs/common';
import { DatabaseModule } from '../../database/database.module';
import { RedisModule } from '../../infrastructure/redis/redis.module';
import { JobsModule } from '../jobs/jobs.module';
import { StatusController } from './status.controller';
import { StatusService } from './status.service';
@Module({
  imports: [DatabaseModule, RedisModule, JobsModule],
  controllers: [StatusController],
  providers: [StatusService],
})
export class StatusModule {}
