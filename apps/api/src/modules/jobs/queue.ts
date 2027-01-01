import { requireRule } from '#shared/domain';
import type { Job } from '#shared/model';
import { digest } from '../../common/lib/digest';
import { canInvoice, canPrint, cfg } from '../../config/environment';
import { type Sql } from '../../database/sql';
import { makeTicket } from '../../infrastructure/receipts/ticket';
import * as repository from './queue.repository';

// A switch from sandbox to production, to a different provider account, or to
// another HTTP receiver must never redirect pending work silently.
export function partner(kind: Job['kind']) {
  if (kind === 'invoice' || kind === 'credit') {
    const target = cfg.direct
      ? ['sepay', cfg.direct.mode, cfg.direct.provider, cfg.direct.store, cfg.direct.series]
      : ['api', cfg.invoice];
    return {
      available: canInvoice,
      url: cfg.invoice,
      token: cfg.invoiceToken,
      printer: '',
      direct: !!cfg.direct,
      destination: digest(JSON.stringify(target)),
    };
  }
  const printer = cfg.cups[kind];
  return {
    available: !!printer || canPrint,
    url: cfg.printer,
    token: cfg.printToken,
    printer,
    direct: false,
    destination: digest(printer ? 'cups:' + printer : 'api:' + cfg.printer),
  };
}

export async function enqueue(db: Sql, orderId: string, kind: Job['kind']) {
  const shop = await repository.shop(db);
  if (kind === 'kitchen' && !shop.print_kitchen) return;
  if (kind === 'receipt' && !shop.print_receipt) return;
  if (kind === 'invoice' && !shop.invoice_enabled) return;
  const parent = kind === 'credit' ? await repository.parentDestination(db, orderId) : undefined;
  if (kind === 'credit' && !parent) return;
  const o = await repository.order(db, orderId);
  const payload = makeTicket(shop, o, kind === 'kitchen');
  const target = partner(kind);
  await repository.insertJob(db, { kind, orderId, payload, target, parent });
}

export async function retryJob(db: Sql, id: string) {
  const job = await repository.lockFailedJob(db, id);
  const target = partner(job.kind);
  requireRule(target.available, 'Chưa cấu hình kết nối này trên máy chủ.');
  requireRule(
    !job.destination || job.destination === target.destination,
    'Đích gửi đã thay đổi. Đối chiếu với cấu hình cũ trước khi xử lý.',
  );
  if (job.kind === 'credit') {
    const parent = await repository.originalInvoice(db, job.order_id);
    requireRule(
      parent.state === 'done' && (!parent.destination || parent.destination === target.destination),
      'Cần xử lý hóa đơn gốc ở cùng nhà cung cấp trước.',
    );
  }
  await repository.retry(db, id, target.destination);
}
