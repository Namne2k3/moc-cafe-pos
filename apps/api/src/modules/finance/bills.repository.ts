import { type Sql } from '../../database/sql';

export async function generateBills(db: Sql) {
  // Bù cả tháng tắt máy. Ngày 31 được rút về ngày cuối của tháng ngắn.
  return db.run(`INSERT INTO bills(rule_id,label,category,amount,due_on)
  SELECT r.id,r.label,r.category,r.amount,d.due_on FROM expense_rules r
  CROSS JOIN LATERAL generate_series(date_trunc('month',r.starts_on::timestamp),date_trunc('month',current_date::timestamp),interval '1 month') m
  CROSS JOIN LATERAL (SELECT least(m::date+(r.due_day-1),(m+interval '1 month - 1 day')::date) due_on) d
  WHERE r.active AND d.due_on>=r.starts_on ON CONFLICT DO NOTHING`);
}
