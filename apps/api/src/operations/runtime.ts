import { cfg } from '../config/environment';
import { type Sql } from '../database/sql';
import { identity, migrations, schemaRef } from './identity';

import * as repository from './operations.repository';

export async function binding(db: Sql) {
  const row = await repository.readBinding(db);
  if (
    !identity ||
    row.placement_id !== identity.placementId ||
    row.site_id !== identity.siteId ||
    row.generation !== identity.generation ||
    cfg.mode !== 'live'
  )
    throw Error('WRONG_GENERATION');
  return row;
}

export async function verifySchema(db: Sql) {
  const applied = await repository.appliedMigrations(db);
  const ref = schemaRef(applied);
  if (schemaRef(migrations()) !== ref) throw Error('SCHEMA_MISMATCH');
  return ref;
}

export async function verifyBoot(db: Sql) {
  if (!identity) return;
  await binding(db);
  await verifySchema(db);
  await repository.checkShopTables(db);
}

export async function blocked(db: Sql) {
  return Boolean(identity && (await binding(db)).maintenance);
}

export async function readBlockers(db: Sql) {
  const flags = await repository.readActivity(db);
  return [
    ...(flags.shift ? ['SHIFT_OPEN'] : []),
    ...(flags.orders ? ['ORDER_OPEN'] : []),
    ...(flags.outgoing ? ['OUTBOX_BUSY'] : []),
    ...(cfg.sepay ? ['PAYMENT_INBOX_UNAVAILABLE'] : []),
  ];
}
