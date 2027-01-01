import { Module } from '@nestjs/common';
import { Db } from './database.service';

@Module({ providers: [Db], exports: [Db] })
export class DatabaseModule {}
