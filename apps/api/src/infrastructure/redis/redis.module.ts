import { Module } from '@nestjs/common';
import { Bus } from './redis.service';

@Module({ providers: [Bus], exports: [Bus] })
export class RedisModule {}
