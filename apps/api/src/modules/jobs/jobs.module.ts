import { Module } from '@nestjs/common';
import { DatabaseModule } from '../../database/database.module';
import { RedisModule } from '../../infrastructure/redis/redis.module';
import { WorkerRepository } from './worker.repository';
import { Worker } from './worker.service';

@Module({
  imports: [DatabaseModule, RedisModule],
  providers: [WorkerRepository, Worker],
  exports: [Worker],
})
export class JobsModule {}
