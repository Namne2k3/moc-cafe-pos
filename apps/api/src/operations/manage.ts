import 'reflect-metadata';
import { Db } from '../database/database.service';
import { manageSchema } from './dto/manage.dto';
import { execute } from './operations.service';

async function main() {
  const db = new Db();
  try {
    let text = '';
    for await (const chunk of process.stdin) {
      text += chunk;
      if (text.length > 8192) throw Error('INPUT_TOO_LARGE');
    }
    console.log(JSON.stringify(await execute(db, manageSchema.parse(JSON.parse(text)))));
  } catch (err) {
    const message = err instanceof Error ? err.message : '';
    console.log(
      JSON.stringify({
        ok: false,
        code: /^[A-Z_]{3,45}$/.test(message) ? message : 'OPERATION_REJECTED',
      }),
    );
    process.exitCode = 1;
  } finally {
    await db.onModuleDestroy();
  }
}

void main();
