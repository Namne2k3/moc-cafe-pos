import { Module } from '@nestjs/common';
import { CommandsModule } from '../../common/commands/commands.module';
import { DatabaseModule } from '../../database/database.module';
import { CatalogController } from './catalog.controller';
import { CatalogRepository } from './catalog.repository';
import { CatalogService } from './catalog.service';

@Module({
  imports: [DatabaseModule, CommandsModule],
  controllers: [CatalogController],
  providers: [CatalogRepository, CatalogService],
})
export class CatalogModule {}
