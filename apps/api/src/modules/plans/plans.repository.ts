import { type BusinessPlan } from '#shared/plan';
import { Inject, Injectable } from '@nestjs/common';
import { Db } from '../../database/database.service';
import type { Sql } from '../../database/sql';
import { type SavePlanDto } from './dto/plans.dto';

const stale = 'Phương án vừa thay đổi ở máy khác. Mở lại bản mới trước khi sửa.';

const fields = 'id,name,inputs,version,updated_at';
@Injectable()
export class PlansRepository {
  constructor(@Inject(Db) private readonly db: Db) {}
  list() {
    return this.db.all<BusinessPlan>(
      'SELECT ' + fields + ' FROM business_plans ORDER BY updated_at DESC,id',
    );
  }
  update(db: Sql, p: SavePlanDto, userId: string) {
    return db.one<BusinessPlan>(
      'UPDATE business_plans SET name=$1,inputs=$2,version=version+1,updated_by=$3,updated_at=now() WHERE id=$4 AND version=$5 RETURNING ' +
        fields,
      [p.name, p.inputs, userId, p.id, p.version],
      stale,
    );
  }
  create(db: Sql, p: SavePlanDto, userId: string) {
    return db.one<BusinessPlan>(
      'INSERT INTO business_plans(name,inputs,updated_by) VALUES($1,$2,$3) RETURNING ' + fields,
      [p.name, p.inputs, userId],
    );
  }
  remove(db: Sql, pk: string, version: number) {
    return db.one<BusinessPlan>(
      'DELETE FROM business_plans WHERE id=$1 AND version=$2 RETURNING ' + fields,
      [pk, version],
      stale,
    );
  }
}
