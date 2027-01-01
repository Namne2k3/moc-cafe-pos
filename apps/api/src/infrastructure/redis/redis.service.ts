import { Injectable, OnModuleDestroy, OnModuleInit, HttpException } from '@nestjs/common';
import Redis from 'ioredis';
import { randomUUID } from 'node:crypto';
import { Subject } from 'rxjs';
import { cfg } from '../../config/environment';
import { digest } from '../../common/lib/digest';

@Injectable()
export class Bus implements OnModuleInit, OnModuleDestroy {
  private redis = new Redis(cfg.redisUrl, {
    lazyConnect: true,
    enableOfflineQueue: false,
    maxRetriesPerRequest: 1,
    connectTimeout: 2000,
    commandTimeout: 2000,
  });
  private sub = this.redis.duplicate();
  private channel = cfg.prefix + 'changes';
  private instance = randomUUID();
  private fallback = new Map<string, { n: number; until: number }>();
  readonly changes = new Subject<string>();
  get ready() {
    return this.redis.status === 'ready' && this.sub.status === 'ready';
  }
  async onModuleInit() {
    for (const r of [this.redis, this.sub]) r.on('error', () => {});
    this.sub.on('ready', () => {
      void this.sub.subscribe(this.channel).catch(() => {});
    });
    this.sub.on('message', (_, value) => {
      if (value !== this.instance) this.changes.next('refresh');
    });
    await Promise.allSettled([this.redis.connect(), this.sub.connect()]);
  }
  changed() {
    this.changes.next('refresh');
    if (this.ready) void this.redis.publish(this.channel, this.instance).catch(() => {});
  }
  async throttle(key: string, limit: number, seconds = 60) {
    const id = cfg.prefix + 'rate:' + digest(key);
    let count: number;
    try {
      count = Number(
        await this.redis.eval(
          "local n=redis.call('incr',KEYS[1]); if n==1 then redis.call('expire',KEYS[1],ARGV[1]) end; return n",
          1,
          id,
          seconds,
        ),
      );
    } catch {
      const now = Date.now();
      if (this.fallback.size > 4096)
        for (const [k, v] of this.fallback) if (v.until <= now) this.fallback.delete(k);
      const old = this.fallback.get(id);
      const entry = old && old.until > now ? old : { n: 0, until: now + seconds * 1000 };
      count = ++entry.n;
      if (this.fallback.size < 10000 || old) this.fallback.set(id, entry);
      else count = limit + 1;
    }
    if (count > limit) throw new HttpException('Thao tác quá nhanh. Vui lòng chờ rồi thử lại.', 429);
  }
  onModuleDestroy() {
    this.changes.complete();
    this.sub.disconnect();
    this.redis.disconnect();
  }
}
