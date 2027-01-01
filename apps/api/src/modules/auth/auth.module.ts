import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { DatabaseModule } from '../../database/database.module';
import { RedisModule } from '../../infrastructure/redis/redis.module';
import { AuthController } from './auth.controller';
import { AuthRepository } from './auth.repository';
import { EnrollmentRepository } from './enrollment.repository';
import { EnrollmentService } from './enrollment.service';
import { AuthService } from './auth.service';
import { SessionGuard } from './guards/session.guard';
import { SessionService } from './session.service';
@Module({
  imports: [DatabaseModule, RedisModule],
  controllers: [AuthController],
  providers: [
    AuthRepository,
    EnrollmentRepository,
    EnrollmentService,
    SessionService,
    AuthService,
    { provide: APP_GUARD, useClass: SessionGuard },
  ],
})
export class AuthModule {}
