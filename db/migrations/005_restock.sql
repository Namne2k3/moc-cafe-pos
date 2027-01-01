ALTER TABLE shop ADD COLUMN auto_restock boolean NOT NULL DEFAULT true;
ALTER TABLE purchases ADD COLUMN estimated boolean NOT NULL DEFAULT false;
ALTER TABLE purchases ADD COLUMN suggested_by_shift uuid REFERENCES shifts;
ALTER TABLE purchases ADD CONSTRAINT estimate_is_a_draft CHECK (NOT estimated OR state <> 'received');
CREATE INDEX open_purchases ON purchases(state) WHERE state='draft';
