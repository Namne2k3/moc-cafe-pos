import { Module } from '@nestjs/common';
import { CommandsModule } from '../../common/commands/commands.module';
import { DatabaseModule } from '../../database/database.module';
import { TeamController } from './team.controller';
import { TeamRepository } from './team.repository';
import { TeamService } from './team.service';

@Module({
  imports: [DatabaseModule, CommandsModule],
  controllers: [TeamController],
  providers: [TeamRepository, TeamService],
})
export class TeamModule {}
