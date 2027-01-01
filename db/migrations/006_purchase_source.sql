ALTER TABLE purchases ADD COLUMN invoice_ref text;
ALTER TABLE purchases ADD COLUMN invoice_day date;
ALTER TABLE purchases ADD COLUMN invoice_total bigint;
ALTER TABLE purchases ADD CONSTRAINT invoice_gross_total CHECK (
 (invoice_ref IS NULL AND invoice_day IS NULL AND invoice_total IS NULL)
 OR (invoice_ref IS NOT NULL AND invoice_day IS NOT NULL AND invoice_total IS NOT NULL AND invoice_total=total)
);
CREATE UNIQUE INDEX one_purchase_per_invoice ON purchases(invoice_ref)
 WHERE invoice_ref IS NOT NULL AND state <> 'cancelled';
