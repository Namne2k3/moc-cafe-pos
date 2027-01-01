import { Module } from '@nestjs/common';
import { CommandsModule } from '../../common/commands/commands.module';
import { DatabaseModule } from '../../database/database.module';
import { TablesController } from './tables.controller';
import { TablesRepository } from './tables.repository';
import { TablesService } from './tables.service';

@Module({
  imports: [DatabaseModule, CommandsModule],
  controllers: [TablesController],
  providers: [TablesRepository, TablesService],
})
export class TablesModule {}
