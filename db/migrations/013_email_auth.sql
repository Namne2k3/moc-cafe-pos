ALTER TABLE staff
  ADD COLUMN email text,
  ADD COLUMN email_verified_at timestamptz,
  ADD COLUMN email_challenge jsonb,
  ADD COLUMN invitation jsonb,
  ADD CONSTRAINT staff_email_normalized CHECK (email IS NULL OR (email=lower(btrim(email)) AND length(email)<=254)),
  ADD CONSTRAINT staff_verified_address CHECK (email_verified_at IS NULL OR email IS NOT NULL);
CREATE UNIQUE INDEX staff_email ON staff(email) WHERE email IS NOT NULL;
