import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto';

export function token(size = 32) {
  return randomBytes(size).toString('base64url');
}

function derive(input: string, salt: string) {
  return new Promise<Buffer>((resolve, reject) =>
    scrypt(input, salt, 64, { N: 32768, r: 8, p: 3, maxmem: 64 * 1024 * 1024 }, (err, key) =>
      err ? reject(err) : resolve(key),
    ),
  );
}

export async function hashPassword(input: string) {
  const salt = token(18);
  return salt + ':' + (await derive(input, salt)).toString('hex');
}

export async function verifyPassword(input: string, hash?: string) {
  const [salt, digest] = (hash || ':').split(':');
  const key = await derive(input, salt || 'unavailable');
  const expected = Buffer.from(digest || '', 'hex');
  return expected.length === key.length && timingSafeEqual(key, expected);
}
