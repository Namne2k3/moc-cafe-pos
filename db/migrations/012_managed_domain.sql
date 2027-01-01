-- Existing managed stores get the same optional local alias as fresh installations.
-- Personal/demo schemas do not own an Agent binding.
DO $$
BEGIN
  IF current_schema() = 'public' AND to_regclass('moc_ops.binding') IS NOT NULL THEN
    ALTER TABLE moc_ops.binding ADD COLUMN IF NOT EXISTS local_domain text;
  END IF;
END $$;
