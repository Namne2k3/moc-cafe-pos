import { Pool, type PoolClient } from 'pg';
import { requireRule } from '#shared/domain';
import type { User } from '#shared/model';

export type Actor = Pick<User, 'id' | 'name'> | null;
export class Sql {
  constructor(protected readonly client: Pool | PoolClient) {}
  async run(sql: string, values: unknown[] = []) {
    return (await this.client.query(sql, values)).rowCount ?? 0;
  }
  async all<T = Record<string, unknown>>(sql: string, values: unknown[] = []): Promise<T[]> {
    return (await this.client.query(sql, values)).rows as T[];
  }
  async first<T = Record<string, unknown>>(sql: string, values: unknown[] = []): Promise<T | undefined> {
    return (await this.all<T>(sql, values))[0];
  }
  async one<T = Record<string, unknown>>(
    sql: string,
    values: unknown[] = [],
    msg = 'Không tìm thấy dữ liệu. Vui lòng tải lại.',
  ): Promise<T> {
    const row = await this.first<T>(sql, values);
    requireRule(row, msg);
    return row;
  }
  async audit(user: Actor, action: string, entity: string | number = '', detail: object = {}) {
    await this.run(
      'INSERT INTO audit(actor_id,actor_name,action,entity,detail) VALUES ($1,$2,$3,$4,$5)',
      [user?.id, user?.name || 'Hệ thống', action, String(entity), detail],
    );
  }
  // Chỉ truyền tên bảng và cột cố định phía máy chủ. Dữ liệu luôn là tham số.
  async save(table: string, id: string | undefined, fields: Record<string, unknown>) {
    const keys = Object.keys(fields);
    if (![table, ...keys].every((k) => /^[a-z_]+$/.test(k))) throw Error('SQL identifier');
    const values = Object.values(fields);
    const params = keys.map((_, i) => '$' + (i + 1));
    const sql = id
      ? 'UPDATE ' +
        table +
        ' SET ' +
        keys.map((k, i) => k + '=' + params[i]).join(',') +
        ' WHERE id=$' +
        (values.length + 1)
      : 'INSERT INTO ' + table + ' (' + keys.join(',') + ') VALUES (' + params.join(',') + ')';
    if (id) values.push(id);
    return (await this.one<{ id: string }>(sql + ' RETURNING id', values)).id;
  }
}
