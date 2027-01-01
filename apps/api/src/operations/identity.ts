import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import { z } from 'zod';

export const identity = process.env.MOC_PLACEMENT_ID
  ? z
      .strictObject({
        placementId: z.uuid(),
        siteId: z.uuid(),
        generation: z.coerce.number().int().positive(),
        digest: z.string().regex(/^sha256:[a-f0-9]{64}$/),
        version: z.string().regex(/^\d+\.\d+\.\d+$/),
      })
      .parse({
        placementId: process.env.MOC_PLACEMENT_ID,
        siteId: process.env.MOC_SITE_ID,
        generation: process.env.MOC_GENERATION,
        digest: process.env.MOC_IMAGE_DIGEST,
        version: process.env.MOC_VERSION,
      })
  : null;

if (process.env.MOC_MANAGED === '1' && !identity) throw Error('Thiếu danh tính bản cài.');

export function migrations() {
  return readdirSync('db/migrations')
    .filter((name) => name.endsWith('.sql'))
    .sort()
    .map((name) => {
      const checksum = createHash('sha256')
        .update(readFileSync('db/migrations/' + name))
        .digest('hex');
      return { name, checksum };
    });
}

export function schemaRef(rows: { name: string; checksum: string }[]) {
  return createHash('sha256').update(JSON.stringify(rows)).digest('hex');
}
