import { Module } from '@nestjs/common';
import { CommandsModule } from '../../common/commands/commands.module';
import { DatabaseModule } from '../../database/database.module';
import { RedisModule } from '../../infrastructure/redis/redis.module';
import { BankController } from './bank.controller';
import { BankRepository } from './bank.repository';
import { BankService } from './bank.service';

@Module({
  imports: [DatabaseModule, CommandsModule, RedisModule],
  controllers: [BankController],
  providers: [BankRepository, BankService],
})
export class BankModule {}
