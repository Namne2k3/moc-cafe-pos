-- Sự kiện tách theo thời điểm phát sinh để hoàn trong kỳ sau không đổi doanh số đã chốt.
CREATE VIEW business_events AS
SELECT paid_at at_time,total::bigint sales,0::bigint refunds,subtotal::bigint gross,discount::bigint discounts,1 orders,0 refund_count,
 (SELECT sum((l->>'qty')::int) FROM jsonb_array_elements(items) l) units,customer_id,
 cost cogs,0::bigint expenses,0::bigint loss,0::bigint income
FROM orders WHERE paid_at IS NOT NULL
UNION ALL
SELECT refunded_at,0,total,0,0,0,1,0,NULL,CASE WHEN stock_returned THEN -cost ELSE 0 END,0,0,0
FROM orders WHERE refunded_at IS NOT NULL
UNION ALL
SELECT cancelled_at,0,0,0,0,0,0,0,NULL,0,0,cost,0
FROM orders WHERE cancelled_at IS NOT NULL AND paid_at IS NULL AND NOT stock_returned AND cost>0
UNION ALL
SELECT created_at,0,0,0,0,0,0,0,NULL,0,CASE WHEN kind='expense' THEN amount ELSE 0 END,0,CASE WHEN kind='income' THEN amount ELSE 0 END
FROM entries WHERE kind IN ('expense','income')
UNION ALL
SELECT created_at,0,0,0,0,0,0,0,NULL,0,0,-cost,0
FROM stock_moves WHERE kind IN ('waste','count') AND cost<0;
CREATE INDEX ON orders(cancelled_at) WHERE cancelled_at IS NOT NULL;
CREATE INDEX ON reservations(starts_at);
CREATE INDEX ON bank_events(state);
CREATE INDEX ON purchases(due_on) WHERE paid_at IS NULL;
