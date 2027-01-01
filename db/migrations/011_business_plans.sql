-- Planning inputs are isolated from actual orders, accounting and payments.
CREATE TABLE business_plans (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL CHECK (char_length(name) BETWEEN 1 AND 100),
  inputs jsonb NOT NULL CHECK (jsonb_typeof(inputs)='object'),
  version integer NOT NULL DEFAULT 1 CHECK (version>=1),
  updated_at timestamptz NOT NULL DEFAULT now(),
  updated_by uuid NOT NULL REFERENCES staff
);
CREATE UNIQUE INDEX business_plans_by_name ON business_plans(lower(name));
