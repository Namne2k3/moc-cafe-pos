import { Module } from '@nestjs/common';
import { Commands } from './commands.service';
import { DatabaseModule } from '../../database/database.module';
import { RedisModule } from '../../infrastructure/redis/redis.module';

@Module({ imports: [DatabaseModule, RedisModule], providers: [Commands], exports: [Commands] })
export class CommandsModule {}
