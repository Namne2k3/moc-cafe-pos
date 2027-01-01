import { salesRoles, type User } from '#shared/model';
import { Inject, Injectable } from '@nestjs/common';
import { Db } from '../../database/database.service';
import type { Sql } from '../../database/sql';
import { type SaveProductDto } from './dto/catalog.dto';

@Injectable()
export class CatalogRepository {
  constructor(@Inject(Db) private readonly db: Db) {}
  tables(role: User['role'], manage: boolean) {
    return this.db.all(
      'SELECT id,name,seats,area,active' +
        (salesRoles.includes(role) ? ',token' : '') +
        ' FROM cafe_tables ' +
        (manage ? '' : 'WHERE active') +
        ' ORDER BY area,name',
    );
  }
  photo(pk: string) {
    return this.db.first<{ data: Buffer }>('SELECT data FROM photos WHERE id=$1', [pk]);
  }
  storePhoto(data: Buffer) {
    return this.db.save('photos', undefined, { data });
  }
  activeIngredients(db: Sql, required: string[]) {
    return db.all('SELECT id FROM ingredients WHERE id=ANY($1::uuid[]) AND active', [required]);
  }
  requirePhoto(db: Sql, photo: string) {
    return db.one('SELECT id FROM photos WHERE id=$1', [photo]);
  }
  saveProduct(
    db: Sql,
    pk: string | undefined,
    input: Omit<SaveProductDto, 'id' | 'recipe' | 'variants' | 'toppings'>,
    variants: SaveProductDto['variants'],
  ) {
    return db.save('products', pk, {
      ...input,
      variants: JSON.stringify(variants),
      updated_at: new Date(),
    });
  }
  clearRecipe(db: Sql, saved: string) {
    return db.run('DELETE FROM recipes WHERE product_id=$1', [saved]);
  }
  addIngredient(db: Sql, saved: string, r: SaveProductDto['recipe'][number]) {
    return db.run('INSERT INTO recipes VALUES($1,$2,$3)', [saved, r.ingredient_id, r.quantity]);
  }
  clearToppings(db: Sql, saved: string) {
    return db.run('DELETE FROM toppings WHERE product_id=$1', [saved]);
  }
  addTopping(db: Sql, saved: string, t: SaveProductDto['toppings'][number], index: number) {
    return db.run(
      'INSERT INTO toppings(product_id,name,position,extra,ingredient_id,quantity) VALUES($1,$2,$3,$4,$5,$6)',
      [saved, t.name, index, t.extra, t.ingredient_id, t.quantity],
    );
  }
  hasCatalog(db: Sql) {
    return db.first(
      'SELECT id FROM ingredients UNION ALL SELECT id FROM products UNION ALL SELECT id FROM cafe_tables LIMIT 1',
    );
  }
}
