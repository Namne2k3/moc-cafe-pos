-- A request accepted by an invoice API is still awaiting issuance.
ALTER TABLE jobs DROP CONSTRAINT jobs_state_check;
ALTER TABLE jobs ADD CONSTRAINT jobs_state_check
  CHECK (state IN ('pending','sending','waiting','done','failed','held','cancelled'));
ALTER TABLE jobs ADD COLUMN tracking text;
ALTER TABLE jobs ADD COLUMN checks integer NOT NULL DEFAULT 0;
ALTER TABLE jobs ADD COLUMN destination text;
ALTER TABLE jobs ADD COLUMN lease uuid;

-- Keep one obligation per template and calendar month even after a due-day edit.
CREATE UNIQUE INDEX one_bill_per_month ON bills(rule_id, date_trunc('month',due_on::timestamp));
