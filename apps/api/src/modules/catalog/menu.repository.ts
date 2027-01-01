import { type Product } from '#shared/model';
import { type Sql } from '../../database/sql';

export async function menu(db: Sql, manage = false) {
  const rows = await db.all<Product>(
    'SELECT ' +
      (manage
        ? '*'
        : 'id,name,category,description,price,photo,variants,toppings,available,active,position') +
      ' FROM priced_menu ' +
      (manage ? '' : 'WHERE active') +
      ' ORDER BY position,name',
  );
  return manage
    ? rows
    : rows.map((p) => ({
        ...p,
        toppings: p.toppings?.map(({ name, extra, available }) => ({ name, extra, available })),
      }));
}
