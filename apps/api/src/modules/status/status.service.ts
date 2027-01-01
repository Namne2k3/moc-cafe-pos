import { Inject, Injectable, MessageEvent } from '@nestjs/common';
import { map, merge, Observable, takeUntil, timer } from 'rxjs';
import { Db } from '../../database/database.service';
import { Bus } from '../../infrastructure/redis/redis.service';
import { identity } from '../../operations/identity';
import { binding } from '../../operations/runtime';
import { Worker } from '../jobs/worker.service';

@Injectable()
export class StatusService {
  constructor(
    @Inject(Db) private readonly db: Db,
    @Inject(Bus) private readonly bus: Bus,
    @Inject(Worker) private readonly worker: Worker,
  ) {}
  updates(): Observable<MessageEvent> {
    return merge(this.bus.changes, timer(0, 25000).pipe(map(() => 'ping'))).pipe(
      map((data) => ({ data })),
      takeUntil(timer(30 * 60 * 1000)),
    );
  }
  async health() {
    if (identity) {
      const current = await binding(this.db);
      return {
        status: this.bus.ready && this.worker.ready ? 'ok' : 'degraded',
        postgres: 'ok',
        redis: this.bus.ready ? 'ok' : 'degraded',
        worker: this.worker.ready ? 'ok' : 'degraded',
        placementId: identity.placementId,
        version: identity.version,
        maintenance: current.maintenance,
      };
    }
    await this.db.ping();
    return { status: 'ok', postgres: 'ok', redis: this.bus.ready ? 'ok' : 'degraded' };
  }
}
