-- A printed QR alone cannot ring for service. Only a guest's own open ticket can.
CREATE TABLE service_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL REFERENCES orders,
  kind text NOT NULL CHECK (kind IN ('help', 'bill')),
  created_at timestamptz NOT NULL DEFAULT now(),
  resolved_at timestamptz,
  resolved_by uuid REFERENCES staff,
  CHECK (resolved_by IS NULL OR resolved_at IS NOT NULL)
);
CREATE UNIQUE INDEX one_open_call_per_kind ON service_requests(order_id, kind)
  WHERE resolved_at IS NULL;
CREATE INDEX service_request_history ON service_requests(order_id, created_at DESC);

CREATE VIEW guest_service_orders AS
SELECT o.id, o.number, o.payment, o.table_id, o.tracking
FROM orders o
JOIN shifts s ON s.id=o.shift_id
WHERE o.source='qr' AND o.service='table' AND s.closed_at IS NULL
  AND o.state NOT IN ('pending','cancelled')
  AND (o.state<>'served' OR o.payment='unpaid')
  AND o.created_at>now()-interval '48 hours'
  AND EXISTS (SELECT 1 FROM shop WHERE qr_mode<>'off');

-- Use the same resolution rule for cash, bank callbacks, refunds and batch payments.
-- Payment only closes the bill request while drinks are still being prepared.
CREATE FUNCTION finish_service_requests() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  UPDATE service_requests SET resolved_at=now()
  WHERE order_id=NEW.id AND resolved_at IS NULL
    AND (NEW.state='cancelled' OR NEW.service<>'table'
      OR (NEW.payment<>'unpaid' AND (kind='bill' OR NEW.state='served')));
  RETURN NEW;
END $$;
CREATE TRIGGER settle_service_requests
AFTER UPDATE OF state, payment, service ON orders
FOR EACH ROW WHEN (OLD.source='qr')
EXECUTE FUNCTION finish_service_requests();
