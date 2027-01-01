import 'reflect-metadata';
import { Db } from './database.service';
import { initialize } from './initialize';
import { identity } from '../operations/identity';
import { verifyBoot } from '../operations/runtime';

export async function prepareDatabase(db: Db) {
  if (identity) await verifyBoot(db);
  else {
    // A managed volume must never fall back to standalone auto-initialisation.
    const bound = await db.first("SELECT 1 FROM pg_namespace WHERE nspname='moc_ops'");
    if (bound) throw Error('Bản cài đã thuộc hệ thống quản trị. Thiếu danh tính máy.');
    await initialize(db);
  }
}
