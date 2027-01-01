import { Inject, Injectable, OnApplicationBootstrap, OnModuleDestroy } from '@nestjs/common';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { cfg } from '../../config/environment';
import { Db } from '../../database/database.service';
import { Bus } from '../../infrastructure/redis/redis.service';
import { blocked } from '../../operations/runtime';
import { generateBills } from '../finance/bills.repository';
import { deliverNext } from './dispatch';
import { WorkerRepository } from './worker.repository';

@Injectable()
export class Worker implements OnApplicationBootstrap, OnModuleDestroy {
  private timers: NodeJS.Timeout[] = [];
  private working = false;
  private lastTick = 0;
  get ready() {
    return this.timers.length > 0 && Date.now() - this.lastTick < 30000;
  }
  private housekeeping = false;
  constructor(
    @Inject(WorkerRepository) private readonly repository: WorkerRepository,
    @Inject(Db) private readonly db: Db,
    @Inject(Bus) private readonly bus: Bus,
  ) {}
  onApplicationBootstrap() {
    const run = (fn: () => Promise<unknown>, ms: number) => {
      const tick = () =>
        void fn().catch((error) =>
          console.error('[Tác vụ]', error instanceof Error ? error.message : 'Lỗi hệ thống'),
        );
      this.timers.push(setInterval(tick, ms));
      tick();
    };
    run(() => this.maintain(), 60000);
    run(() => this.dispatch(), 3000);
  }
  onModuleDestroy() {
    for (const t of this.timers) clearInterval(t);
  }
  async maintain() {
    if (this.housekeeping || (await blocked(this.db))) return;
    this.housekeeping = true;
    try {
      const changed = await this.db.tx(
        async (db) => {
          await this.repository.expireSessions(db);
          await this.repository.expireCommands(db);
          const overdue = await this.repository.markMissedReservations(db);
          return (await generateBills(db)) + overdue;
        },
        { lock: true },
      );
      if (changed) this.bus.changed();
      if (cfg.backups) {
        const claim = await this.repository.claimBackup();
        if (claim) {
          try {
            await promisify(execFile)(process.execPath, ['scripts/backup.mjs', '--scheduled'], {
              timeout: 5 * 60000,
            });
            await this.repository.backupSucceeded();
          } catch {
            await this.repository.backupFailed();
          }
          this.bus.changed();
        }
      }
    } finally {
      this.housekeeping = false;
    }
  }
  async dispatch() {
    if (this.working) return;
    this.working = true;
    this.lastTick = Date.now();
    try {
      for (let i = 0; i < 10; i++) {
        if (!(await deliverNext(this.db))) break;
        this.bus.changed();
      }
    } finally {
      this.working = false;
    }
  }
}
