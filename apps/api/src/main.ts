import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { z } from 'zod';
import { cfg } from './config/environment';
import { Db } from './database/database.service';
import { AppModule } from './app.module';
import { configureHttp } from './config/http';
import { prepareDatabase } from './database/startup';

export async function bootstrap() {
  z.config(z.locales.vi());
  const app = await NestFactory.create<NestExpressApplication>(AppModule, {
    forceCloseConnections: true,
    rawBody: true,
    logger: ['error', 'warn'],
  });
  configureHttp(app);
  await prepareDatabase(app.get(Db));
  app.enableShutdownHooks();
  await app.listen(cfg.port, cfg.host);
  console.log('Mộc Café · ' + cfg.mode + ' · ' + cfg.publicUrl);
  return app;
}
if (require.main === module)
  void bootstrap().catch((error) => {
    console.error(error);
    process.exit(1);
  });
