import { cfg } from '../../config/environment';
import { type Db } from '../../database/database.service';
import {
  type Delivery,
  InvoiceClient,
  ReviewRequired,
  safeLookup,
} from '../../infrastructure/invoicing/invoice.client';
import { sendToCups, thermalPDF } from '../../infrastructure/printing/thermal-printer';
import { blocked } from '../../operations/runtime';
import type { Outgoing } from './dispatch.repository';
import * as repository from './dispatch.repository';
import { partner } from './queue';

const backoff = [10, 60, 300, 1800, 7200];

const invoice = cfg.direct ? new InvoiceClient(cfg.direct) : undefined;

async function send(job: Outgoing): Promise<Delivery> {
  const { url, token, printer, direct, destination } = partner(job.kind);
  if (
    (job.destination && job.destination !== destination) ||
    (job.parent_target && job.parent_target !== destination)
  )
    throw new ReviewRequired('Đích gửi đã thay đổi. Đối chiếu với cấu hình cũ.');
  if (printer) {
    if (job.recovering)
      throw new ReviewRequired('Máy chủ dừng trong lúc gửi phiếu. Kiểm tra CUPS trước khi thử lại.');
    const pdf = await thermalPDF(job.payload, job.kind === 'kitchen', cfg.paper);
    return { remoteId: await sendToCups(printer, job.id, pdf), lookup: null };
  }
  if (direct && invoice) {
    const tracking = job.tracking || (job.recovering ? '@lookup' : null);
    return invoice.deliver(job.payload, job.kind === 'credit', tracking, job.checks);
  }
  const response = await fetch(url, {
    method: 'POST',
    redirect: 'error',
    headers: {
      'Content-Type': 'application/json',
      Authorization: 'Bearer ' + token,
      'Idempotency-Key': job.id,
    },
    body: JSON.stringify({
      version: 1,
      event_id: job.id,
      kind: job.kind,
      original_invoice: job.kind === 'credit' ? job.parent : undefined,
      data: job.payload,
    }),
    signal: AbortSignal.timeout(15000),
  });
  if (!response.ok) throw Error('Phản hồi HTTP ' + response.status);
  const body = (await response.json()) as { id?: unknown; lookup_url?: unknown };
  if (!body || typeof body.id !== 'string' || !body.id.trim() || body.id.length > 180)
    throw Error('Cầu nối chưa trả mã tiếp nhận hợp lệ.');
  return { remoteId: body.id, lookup: safeLookup(body.lookup_url) };
}

export async function deliverNext(db: Db) {
  // Claim quickly and release the row lock before doing network I/O. A lease
  // protects a recovered request from a response arriving late on a dead worker.
  const job = await db.tx(
    async (tx) => {
      if (await blocked(tx)) return;
      return repository.claim(tx);
    },
    { lock: true, control: true },
  );
  if (!job) return false;
  const endpoint = partner(job.kind);
  if (!endpoint.available) {
    await repository.hold(db, job);
    return true;
  }
  let result: Delivery;
  try {
    result = await send(job);
  } catch (error) {
    const delay = error instanceof ReviewRequired || endpoint.printer ? 0 : backoff[job.attempts - 1];
    // Never persist bearer tokens, response bodies, or a full database error.
    const detail =
      error instanceof Error && !('code' in error)
        ? error.message.slice(0, 180)
        : 'Không thể xác nhận kết quả. Kiểm tra đích gửi.';
    await repository.recordFailure(
      db,
      job,
      delay ? 'pending' : 'failed',
      delay || 0,
      detail,
      job.recovering && endpoint.direct ? '@lookup' : null,
    );
    return true;
  }
  // Failure to persist an acknowledgement must leave the lease recoverable.
  if ('tracking' in result) await repository.waitForReceipt(db, job, result.tracking, result.wait);
  else await repository.complete(db, job, result.remoteId, result.lookup);
  return true;
}
