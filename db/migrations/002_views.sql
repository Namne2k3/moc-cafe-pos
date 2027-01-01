CREATE VIEW stock_summary AS
SELECT i.*,s.name supplier_name,
 coalesce(l.qty,0) qty,coalesce(l.value,0) value,coalesce(l.available,0) available,coalesce(l.expired,0) expired,
 coalesce(l.expiring,0) expiring,l.next_expiry,coalesce(l.unit_cost,0) unit_cost,
 coalesce(d.daily,0) daily
FROM ingredients i LEFT JOIN suppliers s ON s.id=i.supplier_id
LEFT JOIN (
 SELECT ingredient_id,sum(qty) qty,sum(cost) value,
 sum(qty) FILTER(WHERE expires_on IS NULL OR expires_on>=current_date) available,
 sum(qty) FILTER(WHERE expires_on<current_date) expired,
 sum(qty) FILTER(WHERE expires_on BETWEEN current_date AND current_date+3) expiring,
 min(expires_on) next_expiry,
 sum(cost) FILTER(WHERE expires_on IS NULL OR expires_on>=current_date)/
 nullif(sum(qty) FILTER(WHERE expires_on IS NULL OR expires_on>=current_date),0) unit_cost
 FROM lots WHERE qty>0 GROUP BY ingredient_id
) l ON l.ingredient_id=i.id
LEFT JOIN (
 SELECT ingredient_id,greatest(0,-sum(qty)/7) daily FROM stock_moves
 WHERE kind IN ('sale','return') AND created_at>=now()-interval '7 days' GROUP BY ingredient_id
) d ON d.ingredient_id=i.id;

CREATE VIEW menu_products AS
SELECT p.*,
 coalesce(jsonb_agg(jsonb_build_object('ingredient_id',r.ingredient_id,'quantity',r.quantity)
 ORDER BY i.name) FILTER(WHERE r.ingredient_id IS NOT NULL),'[]') recipe,
 CASE WHEN count(r.ingredient_id)=0 THEN NULL ELSE min(floor((CASE WHEN i.active THEN i.available ELSE 0 END)/r.quantity)) END available,
 coalesce(round(sum(i.unit_cost*r.quantity)),0) est_cost
FROM products p LEFT JOIN recipes r ON r.product_id=p.id LEFT JOIN stock_summary i ON i.id=r.ingredient_id
GROUP BY p.id;

CREATE VIEW shift_summary AS
SELECT s.id,s.opened_at,s.closed_at,u.name opener,c.name closer,s.opening_cash,s.counted_cash,s.note,
 coalesce(s.expected_cash,s.opening_cash+coalesce(p.cash,0)+coalesce(e.inflow,0)-coalesce(e.outflow,0)) expected_cash,
 coalesce(p.cash,0) cash,coalesce(p.transfer,0) transfer,coalesce(p.card,0) card,
 coalesce(e.expenses,0) expenses,coalesce(e.inflow,0) inflow,coalesce(e.outflow,0) outflow,
 coalesce(p.tickets,0) tickets,coalesce(o.open_orders,0) open_orders
FROM shifts s JOIN staff u ON u.id=s.opened_by LEFT JOIN staff c ON c.id=s.closed_by
LEFT JOIN LATERAL (
 SELECT sum(amount) FILTER(WHERE method='cash') cash,sum(amount) FILTER(WHERE method='transfer') transfer,
 sum(amount) FILTER(WHERE method='card') card,count(distinct order_id) FILTER(WHERE amount>=0) tickets
 FROM payments WHERE shift_id=s.id
) p ON true
LEFT JOIN LATERAL (
 SELECT sum(amount) FILTER(WHERE kind='expense') expenses,
 sum(amount) FILTER(WHERE method='cash' AND kind IN ('deposit','income')) inflow,
 sum(amount) FILTER(WHERE method='cash' AND kind IN ('expense','withdraw','purchase')) outflow
 FROM entries WHERE shift_id=s.id
) e ON true
LEFT JOIN LATERAL (
 SELECT count(*) open_orders FROM orders
 WHERE shift_id=s.id AND state<>'cancelled' AND (state<>'served' OR payment='unpaid')
) o ON true;

CREATE VIEW order_details AS
SELECT o.id,o.number,o.reference,o.shift_id,o.source,o.service,o.table_id,o.table_name,o.created_by,
 coalesce(s.name,'Khách gọi QR') creator,o.customer_id,c.name customer_name,o.guest,o.note,o.items,o.subtotal,o.promo_code,
 o.discount,o.points_used,o.points_earned,o.total,o.cost,o.state,o.payment,o.created_at,o.accepted_at,o.started_at,o.ready_at,
 o.served_at,o.paid_at,o.refunded_at,o.cancelled_at,o.reason,o.stock_returned,o.buyer,
 coalesce((SELECT jsonb_agg(jsonb_build_object('method',p.method,'amount',p.amount,'tendered',p.tendered,
 'created_at',p.created_at,'external_id',p.external_id) ORDER BY p.created_at) FROM payments p WHERE p.order_id=o.id),'[]') payments
FROM orders o LEFT JOIN staff s ON s.id=o.created_by LEFT JOIN customers c ON c.id=o.customer_id;

CREATE VIEW customer_summary AS
SELECT c.*,coalesce(sum(o.total),0) spent,count(o.id) visits,max(o.paid_at) last_visit
FROM customers c LEFT JOIN orders o ON o.customer_id=c.id AND o.payment='paid'
GROUP BY c.id;
