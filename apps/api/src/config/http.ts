import 'reflect-metadata';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { type Request, type Response, type NextFunction } from 'express';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';
import { cfg } from './environment';
import { Db } from '../database/database.service';
import { binding } from '../operations/runtime';
import { localBase, localAlias } from '../operations/local-domain';
import { identity } from '../operations/identity';

export function configureHttp(app: NestExpressApplication) {
  app.disable('x-powered-by');
  if (cfg.proxy) app.set('trust proxy', 'loopback');
  app.setGlobalPrefix('api');
  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          'upgrade-insecure-requests': cfg.secure ? [] : null,
          'img-src': ["'self'", 'data:', 'blob:'],
          'font-src': ["'self'", 'data:'],
          'frame-ancestors': ["'none'"],
          'connect-src': ["'self'"],
        },
      },
      strictTransportSecurity: cfg.secure ? undefined : false,
      referrerPolicy: { policy: 'no-referrer' },
    }),
  );
  app.use(cookieParser());
  const origins = new Set([
    cfg.publicUrl,
    'http://127.0.0.1:' + cfg.port,
    'http://localhost:' + cfg.port,
  ]);
  if (process.env.NODE_ENV === 'development' || process.argv.includes('--dev')) {
    origins.add('http://127.0.0.1:5290');
    origins.add('http://localhost:5290');
  }
  if (identity) {
    origins.clear();
    origins.add(cfg.publicUrl);
  }
  const hosts = new Set([...origins].map((v) => new URL(v).host));
  const local = identity && localBase(cfg.publicUrl);
  const managedDb = local ? app.get(Db) : null;
  app.use(async (req: Request, res: Response, next: NextFunction) => {
    const reject = (message: string) => res.status(403).json({ statusCode: 403, message });
    const host = req.get('host') || '';
    let expected = cfg.publicUrl;
    if (cfg.tunnelUrl && 'https://' + host === cfg.tunnelUrl) {
      expected = cfg.tunnelUrl;
      res.set('Strict-Transport-Security', 'max-age=86400');
      res.set('X-Robots-Tag', 'noindex, nofollow');
    } else if (!hosts.has(host)) {
      if (!managedDb || !local || !host.endsWith('.localhost:' + local.port) || host.length > 210)
        return reject('Địa chỉ truy cập không khớp PUBLIC_URL.');
      try {
        const current = localAlias(cfg.publicUrl, (await binding(managedDb)).local_domain);
        if (!current || current !== 'http://' + host)
          return reject('Địa chỉ chưa được cấp cho quán này.');
        expected = current;
      } catch {
        return res.status(503).json({ statusCode: 503, message: 'Không xác minh được địa chỉ quán.' });
      }
    }
    if (req.path.startsWith('/api/')) res.set('Cache-Control', 'no-store');
    if (!['GET', 'HEAD', 'OPTIONS'].includes(req.method) && req.path !== '/api/webhooks/sepay') {
      const origin = req.get('origin');
      if (
        req.get('X-Moc-App') !== '1' ||
        (origin && (identity ? origin !== expected : !origins.has(origin)))
      )
        return reject('Yêu cầu không cùng nguồn.');
    }
    next();
  });
  if (existsSync(join(cfg.webRoot, 'index.html'))) {
    app.useStaticAssets(cfg.webRoot, { index: false, maxAge: 0, redirect: false });
    app.use((req: Request, res: Response, next: NextFunction) => {
      if (
        ['GET', 'HEAD'].includes(req.method) &&
        !req.path.startsWith('/api/') &&
        req.accepts('html') &&
        !req.path.includes('.')
      ) {
        res.set('Cache-Control', 'no-store').sendFile('index.html', { root: cfg.webRoot });
      } else next();
    });
  }
}
