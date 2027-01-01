import { Module } from '@nestjs/common';
import { CommandsModule } from '../../common/commands/commands.module';
import { DatabaseModule } from '../../database/database.module';
import { RedisModule } from '../../infrastructure/redis/redis.module';
import { BookingController } from './booking.controller';
import { BookingRepository } from './booking.repository';
import { BookingService } from './booking.service';

@Module({
  imports: [DatabaseModule, CommandsModule, RedisModule],
  controllers: [BookingController],
  providers: [BookingRepository, BookingService],
})
export class BookingModule {}
