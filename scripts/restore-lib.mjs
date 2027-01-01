import { resolve } from 'node:path';
import { readdirSync, statSync, existsSync } from 'node:fs';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { pipeline } from 'node:stream/promises';
import { createInterface } from 'node:readline';

export function findBackup(path) {
  const dir = resolve(process.env.BACKUP_DIR || '.local/backups');
  const latest = !existsSync(dir)
    ? undefined
    : readdirSync(dir)
        .filter((f) => /^moc-[0-9TZ-]+\.dump$/.test(f))
        .sort()
        .at(-1);
  const file = path ? resolve(path) : latest ? resolve(dir, latest) : null;
  if (!file || !existsSync(file) || !statSync(file).isFile())
    throw Error('Chưa tìm thấy bản sao lưu. Chạy npm run backup trước.');
  return file;
}

// A partial archive must never commit. Send COMMIT only once pg_restore has
// exited successfully, and after reconciling stock and every order in SQL.
export async function loadDump({ file, command, args, env = process.env, live = false }) {
  const source = spawn('pg_restore', ['--no-acl', '--no-owner', '--exit-on-error', '-f', '-', file], {
    stdio: ['ignore', 'pipe', 'inherit'],
  });
  const sink = spawn(command, args, { env, stdio: ['pipe', 'pipe', 'inherit'] });
  const sourceResult = once(source, 'close');
  let output = '';
  sink.stdout.on('data', (chunk) => {
    output += chunk.toString();
  });
  async function* transactional(input) {
    yield `BEGIN;
     DO $$ BEGIN
       IF EXISTS (SELECT 1 FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace
         WHERE n.nspname NOT IN ('pg_catalog','information_schema') AND n.nspname NOT LIKE 'pg_%'
         AND c.relkind IN ('r','p','m','f','v','S')) THEN
         RAISE EXCEPTION 'Cơ sở dữ liệu đích không trống';
       END IF;
     END $$;\n`;
    // Client versions 17+ generate this optional SET even for older servers.
    for await (const line of createInterface({ input, crlfDelay: Infinity }))
      if (line !== 'SET transaction_timeout = 0;') yield line + '\n';
    const [srcCode] = await sourceResult;
    if (srcCode !== 0) throw Error('Không đọc được toàn bộ bản sao lưu.');
    yield `SET LOCAL search_path=public;
    DO $$ BEGIN
      IF NOT EXISTS(SELECT 1 FROM shop ${live ? "WHERE mode='live'" : ''})
         OR NOT EXISTS(SELECT 1 FROM staff WHERE role='owner' AND active) THEN
        RAISE EXCEPTION 'Sai chế độ quán hoặc thiếu chủ quán';
      END IF;
      IF EXISTS(SELECT 1 FROM lots l LEFT JOIN (
          SELECT lot_id, SUM(qty) qty,SUM(cost) cost FROM stock_moves GROUP BY lot_id
        ) s ON l.id=s.lot_id WHERE l.qty<>coalesce(s.qty,0) OR l.cost<>coalesce(s.cost,0))
        THEN RAISE EXCEPTION 'Sổ kho không khớp với lô hàng'; END IF;
      IF EXISTS(SELECT 1 FROM orders o LEFT JOIN (
          SELECT order_id,sum(amount) amount FROM payments GROUP BY order_id
        ) p ON p.order_id=o.id WHERE (CASE WHEN o.payment='paid' THEN o.total ELSE 0 END)<>coalesce(p.amount,0))
        THEN RAISE EXCEPTION 'Thanh toán không khớp với đơn hàng'; END IF;
    END $$;\n`;
    if (live)
      yield `DELETE FROM sessions;
      UPDATE shop SET print_kitchen=false,print_receipt=false,invoice_enabled=false,qr_mode='off';
      DO $$ BEGIN
        IF EXISTS(SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='staff' AND column_name='email_challenge')
          THEN UPDATE staff SET email_challenge=NULL,invitation=NULL; END IF;
        IF EXISTS(SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='shop' AND column_name='booking_enabled')
          THEN UPDATE shop SET booking_enabled=false; END IF;
      END $$;
      UPDATE jobs SET state='held',error='Đã khôi phục. Đối chiếu với bên nhận trước khi xử lý.' WHERE state IN ('pending','waiting','sending');
      INSERT INTO audit(actor_name,action,entity,detail) VALUES('Hệ thống','Khôi phục bản sao trên cơ sở dữ liệu mới',current_database(),'{}');
      DELETE FROM maintenance WHERE name='backup';\n`;
    yield `SELECT 'MOC_RESULT '||json_build_object('mode',(SELECT mode FROM shop),
       'owners',(SELECT count(*) FROM staff WHERE role='owner' AND active),
       'orders',(SELECT count(*) FROM orders),'lots',(SELECT count(*) FROM lots),
       'payments',(SELECT count(*) FROM payments),'invalid_lots',0,'invalid_orders',0)::text;
       COMMIT;\n`;
  }
  try {
    const [[dbCode]] = await Promise.all([
      once(sink, 'close'),
      pipeline(source.stdout, transactional, sink.stdin),
      sourceResult,
    ]);
    const result = output.split('\n').find((line) => line.startsWith('MOC_RESULT '));
    if (dbCode !== 0 || !result) throw Error('Không thể khôi phục trọn vẹn bản sao.');
    return JSON.parse(result.slice(11));
  } finally {
    if (source.exitCode == null) source.kill();
    if (sink.exitCode == null) sink.kill();
  }
}
