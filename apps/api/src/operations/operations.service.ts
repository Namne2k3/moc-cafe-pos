import { digest } from '../common/lib/digest';
import type { Db } from '../database/database.service';
import { cfg } from '../config/environment';
import { initialize } from '../database/initialize';
import { localBase } from './local-domain';
import { identity } from './identity';
import { binding, readBlockers, verifySchema } from './runtime';
import type { ManageDto } from './dto/manage.dto';
import * as repository from './operations.repository';

export async function execute(db: Db, input: ManageDto) {
  if (
    !identity ||
    cfg.mode !== 'live' ||
    input.placementId !== identity.placementId ||
    input.siteId !== identity.siteId ||
    input.generation !== identity.generation
  )
    throw Error('WRONG_GENERATION');
  const {
    action,
    jobId,
    fence,
    placementId,
    siteId,
    generation,
    specRev,
    invite,
    name,
    plan,
    validUntil,
  } = input;
  if (action === 'init') {
    if (!invite || !name || !plan || !validUntil) throw Error('MISSING_FIELDS');
    const row = await repository.hasTables(db);
    if (row.exists) {
      const current = await binding(db);
      if (current.job_id !== jobId || current.fence !== fence || !current.maintenance)
        throw Error('EXISTING_VOLUME');
      await verifySchema(db);
      return { ok: true };
    }
    await initialize(db, {
      name,
      placementId,
      siteId,
      generation,
      jobId,
      fence,
      invite,
      plan,
      validUntil,
      specRev,
    });
    return { ok: true };
  }
  const result = await db.tx(
    async (tx) => {
      const current = await binding(tx);
      if (action === 'inspect')
        return {
          ...current,
          schemaRef: await verifySchema(tx),
          blockers: await readBlockers(tx),
        };
      if (
        current.fence > fence ||
        (current.fence === fence && current.job_id !== jobId) ||
        (current.maintenance && current.job_id !== jobId)
      )
        throw Error('STALE_FENCE');
      if (action === 'enter') {
        if (current.fence === fence && !current.maintenance) throw Error('STALE_FENCE');
        const blockers = await readBlockers(tx);
        if (blockers.length) throw Error(blockers[0]);
        await repository.startMaintenance(tx, jobId, fence);
      } else if (action === 'exit' || action === 'migrate') {
        if (current.job_id !== jobId || current.fence !== fence) throw Error('STALE_FENCE');
        if (action === 'migrate') {
          if (!current.maintenance) throw Error('NOT_IN_MAINTENANCE');
          await db.applyMigrations(tx);
        } else {
          await verifySchema(tx);
          await repository.finishMaintenance(tx, specRev);
          if (current.spec_rev > specRev) throw Error('STALE_FENCE');
        }
      } else if (action === 'domain') {
        const d = input.domain;
        if (
          !localBase(cfg.publicUrl) ||
          !d ||
          d.next === d.previous ||
          current.local_domain !== d.previous ||
          current.fence >= fence ||
          current.spec_rev + 1 !== specRev ||
          current.maintenance ||
          current.plan !== plan ||
          current.valid_until !== validUntil
        )
          throw Error('CONFIG_MISMATCH');
        await repository.updateDomain(tx, jobId, fence, specRev, d.next);
      } else if (action === 'config') {
        if (!plan || !validUntil || current.spec_rev >= specRev || current.maintenance)
          throw Error('STALE_CONFIG');
        await repository.updatePlan(tx, jobId, fence, plan, validUntil, specRev);
      } else if (action === 'renew-invite') {
        if (!invite || current.activated || current.maintenance || current.fence >= fence)
          throw Error('INVITE_DISABLED');
        await repository.replaceInvite(tx, jobId, fence, digest(invite));
      }
      await tx.audit(null, 'Điều hành · ' + action, jobId, { fence });
      return { ok: true };
    },
    { lock: true, control: true },
  );
  return result;
}
