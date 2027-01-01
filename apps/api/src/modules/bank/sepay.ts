import { createHmac, timingSafeEqual } from 'node:crypto';

export function verifyWebhook(
  secret: string,
  stamp: string,
  sig: string,
  raw: Buffer,
  now = Date.now(),
) {
  if (
    !secret ||
    !/^\d{10}$/.test(stamp) ||
    Math.abs(now / 1000 - Number(stamp)) > 300 ||
    !/^sha256=[a-f0-9]{64}$/i.test(sig)
  )
    return false;
  const expected = createHmac('sha256', secret)
    .update(stamp + '.')
    .update(raw)
    .digest();
  return timingSafeEqual(expected, Buffer.from(sig.slice(7), 'hex'));
}

export function referenceFrom(code?: string | null, content?: string | null) {
  const refs = new Set(
    (String(code || '') + ' ' + String(content || ''))
      .toUpperCase()
      .match(/MC[A-F0-9]{12}(?![A-F0-9])/g) || [],
  );
  return refs.size === 1 ? [...refs][0] : null;
}
