import { z } from 'zod';

// Domain simulation is restricted to managed stores published on loopback.
// A real hostname must never become a network target from this input.
export const localDomainSchema = z
  .string()
  .max(190)
  .regex(/^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.){2,}[a-z]{2,63}$/)
  .refine((v) => !/\.(localhost|local|internal|invalid|onion|arpa|lan)$/.test(v));

export function localBase(url: string) {
  const base = new URL(url);
  return base.protocol === 'http:' &&
    /^[a-z][a-z0-9-]{1,26}[a-z0-9]\.localhost$/.test(base.hostname) &&
    Number(base.port) >= 17000 &&
    Number(base.port) <= 27999
    ? base
    : null;
}
export function localAlias(url: string, value: string | null) {
  const base = localBase(url);
  if (!base || value === null || !localDomainSchema.safeParse(value).success) return null;
  return 'http://' + value + '.localhost:' + base.port;
}

// Only a machine operator can configure this second origin. The subdomain is always
// derived from the installed store, never from a request or the DNS simulator.
export function tunnelOrigin(url: string, zone: string | undefined, managed: boolean) {
  if (zone === undefined) return null;
  const base = localBase(url);
  const host = base?.hostname.split('.')[0] + '.' + zone;
  if (
    !managed ||
    !base ||
    host.length > 253 ||
    !localDomainSchema.safeParse(host).success ||
    !/^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/.test(zone)
  )
    throw Error('Cấu hình tên miền thử nghiệm không hợp lệ.');
  return 'https://' + host;
}
