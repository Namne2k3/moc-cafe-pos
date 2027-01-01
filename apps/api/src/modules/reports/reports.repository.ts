import type { Report, Summary } from '#shared/model';
import { Inject, Injectable } from '@nestjs/common';
import { Db } from '../../database/database.service';
import { type Sql } from '../../database/sql';
import { type ReportPeriodDto } from './dto/reports.dto';

const sum = `coalesce(sum(sales),0) sales,coalesce(sum(refunds),0) refunds,coalesce(sum(sales-refunds),0) net,
 coalesce(sum(orders),0) orders,coalesce(sum(cogs),0) cogs,coalesce(sum(expenses),0) expenses,coalesce(sum(loss),0) loss,coalesce(sum(income),0) income,
 coalesce(sum(sales-refunds-cogs-expenses-loss+income),0) profit`;

async function totals(db: Sql, start: string, end: string) {
  const result = await db.one<Summary>(
    `SELECT * FROM (SELECT ${sum},coalesce(sum(discounts),0) discounts,
  coalesce(sum(gross),0) gross,coalesce(sum(units),0) units,count(distinct customer_id) customers,
  coalesce(round(sum(sales)::numeric/nullif(sum(orders),0)),0) avg,coalesce(sum(refund_count),0) refund_count
  FROM business_events WHERE at_time>=$1::date AND at_time<$2::date+1) a CROSS JOIN
  (SELECT coalesce(sum(amount) FILTER(WHERE method='cash'),0) cash,coalesce(sum(amount) FILTER(WHERE method='transfer'),0) transfer,
  coalesce(sum(amount) FILTER(WHERE method='card'),0) card
  FROM payments WHERE created_at>=$1::date AND created_at<$2::date+1) p`,
    [start, end],
  );
  return result;
}
@Injectable()
export class ReportsRepository {
  constructor(@Inject(Db) private readonly db: Db) {}
  snapshot(
    { start, end }: ReportPeriodDto,
    previous_start: string,
    previous_end: string,
    length: number,
  ): Promise<Report> {
    return this.db.tx(
      async (db) => {
        const params = [start, end];
        const current = await totals(db, start, end),
          previous = await totals(db, previous_start, previous_end);
        const daily = await db.all<Report['daily'][number]>(
          `SELECT days.d::date AS "day",${sum} FROM generate_series($1::date,$2::date,'1 day') days(d)
   LEFT JOIN (SELECT * FROM business_events WHERE at_time>=$1::date AND at_time<$2::date+1) e ON e.at_time::date=days.d::date
   GROUP BY 1 ORDER BY 1`,
          params,
        );
        const unit = length === 1 ? 'hour' : 'day';
        const series = await db.all<Report['series'][number]>(
          `WITH data AS (SELECT date_trunc('${unit}',at_time) bucket,${sum}
     FROM business_events WHERE at_time>=$3::date AND at_time<$2::date+1 GROUP BY 1)
    SELECT to_char(x,'${length === 1 ? 'HH24:00' : 'YYYY-MM-DD'}') bucket,coalesce(c.net,0) net,coalesce(p.net,0) comparison,
    coalesce(c.orders,0) orders,coalesce(c.profit,0) profit
    FROM generate_series($1::date,($2::date+1)::timestamptz-interval '1 ${unit}',interval '1 ${unit}') x
    LEFT JOIN data c ON c.bucket=x LEFT JOIN data p ON p.bucket=x-make_interval(days=>$4) ORDER BY x`,
          [start, end, previous_start, length],
        );
        const top = await db.all<Report['top'][number]>(
          `SELECT line->>'name' name,max(line->>'photo') photo,sum((line->>'qty')::int) qty,
     sum((line->>'price')::bigint*(line->>'qty')::integer) amount FROM orders o, jsonb_array_elements(o.items) line
     WHERE paid_at>=$1::date AND paid_at<$2::date+1 GROUP BY 1 ORDER BY qty DESC,amount DESC,name`,
          params,
        );
        const channels = await db.all<Report['channels'][number]>(
          `SELECT service,sum(total) amount,count(*) orders FROM orders
    WHERE paid_at>=$1::date AND paid_at<$2::date+1 GROUP BY service ORDER BY amount DESC`,
          params,
        );
        const categories = await db.all<Report['categories'][number]>(
          `SELECT category,sum(amount) amount FROM entries
    WHERE kind='expense' AND created_at>=$1::date AND created_at<$2::date+1 GROUP BY category ORDER BY amount DESC`,
          params,
        );
        const staff = await db.all<Report['staff'][number]>(
          `SELECT coalesce(s.name,'Khách gọi QR') name,count(*) count,sum(total) amount
    FROM orders o LEFT JOIN staff s ON s.id=o.created_by WHERE paid_at>=$1::date AND paid_at<$2::date+1
    GROUP BY s.id ORDER BY amount DESC`,
          params,
        );
        return {
          start,
          end,
          previous_start,
          previous_end,
          current,
          previous,
          daily,
          series,
          top,
          channels,
          categories,
          staff,
        };
      },
      { read: true },
    );
  }
}
