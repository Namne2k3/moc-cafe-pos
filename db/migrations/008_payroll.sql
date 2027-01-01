CREATE TABLE payouts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  number bigint GENERATED ALWAYS AS IDENTITY UNIQUE,
  staff_id uuid NOT NULL REFERENCES staff,
  staff_name text NOT NULL,
  period_start date NOT NULL,
  period_end date NOT NULL CHECK(period_end>=period_start),
  minutes int NOT NULL CHECK(minutes>=0),
  wages bigint NOT NULL CHECK(wages>=0),
  adjustment bigint NOT NULL DEFAULT 0,
  total bigint NOT NULL CHECK(total=wages+adjustment AND total>0),
  note text NOT NULL DEFAULT '',
  entry_id uuid NOT NULL UNIQUE REFERENCES entries,
  created_by uuid NOT NULL REFERENCES staff,
  paid_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE attendance ADD COLUMN payout_id uuid REFERENCES payouts;
ALTER TABLE attendance ADD CONSTRAINT paid_time_closed CHECK (payout_id IS NULL OR clock_out IS NOT NULL);
CREATE INDEX payable_attendance ON attendance(staff_id,clock_in) WHERE payout_id IS NULL;
CREATE INDEX payouts_by_staff ON payouts(staff_id,paid_at);
