import { Inject, Injectable } from '@nestjs/common';
import { Db } from '../../database/database.service';
import type { Sql } from '../../database/sql';
import { type SaveCustomerDto, type SavePromotionDto } from './dto/customers.dto';

@Injectable()
export class CustomersRepository {
  constructor(@Inject(Db) private readonly db: Db) {}
  search(q: string, offset: number) {
    return this.db.all(
      `SELECT * FROM customer_summary WHERE (name ILIKE '%'||$1||'%' OR phone LIKE '%'||$1||'%')
   ORDER BY last_visit DESC NULLS LAST,created_at DESC LIMIT 100 OFFSET $2`,
      [q, offset],
    );
  }
  byId(pk: string) {
    return this.db.one('SELECT * FROM customer_summary WHERE id=$1', [pk]);
  }
  orderHistory(pk: string) {
    return this.db.all(
      'SELECT id,number,total,created_at,state,payment FROM orders WHERE customer_id=$1 ORDER BY created_at DESC LIMIT 100',
      [pk],
    );
  }
  pointsHistory(pk: string) {
    return this.db.all(
      'SELECT e.*,o.number FROM point_entries e LEFT JOIN orders o ON o.id=e.order_id WHERE e.customer_id=$1 ORDER BY e.created_at DESC LIMIT 100',
      [pk],
    );
  }
  saveCustomer(db: Sql, pk: string | undefined, input: Omit<SaveCustomerDto, 'id'>) {
    return db.save('customers', pk, input);
  }
  promotions() {
    return this.db.all('SELECT * FROM promotions ORDER BY active DESC,ends_on DESC,code');
  }
  savePromotion(db: Sql, pk: string | undefined, input: Omit<SavePromotionDto, 'id'>) {
    return db.save('promotions', pk, input);
  }
}
