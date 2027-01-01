ALTER TABLE shop ADD COLUMN booking_enabled boolean NOT NULL DEFAULT false;
ALTER TABLE shop ADD COLUMN booking_open int NOT NULL DEFAULT 420;
ALTER TABLE shop ADD COLUMN booking_close int NOT NULL DEFAULT 1320;
ALTER TABLE shop ADD COLUMN booking_duration int NOT NULL DEFAULT 90;
ALTER TABLE shop ADD CONSTRAINT booking_window CHECK (
  booking_open BETWEEN 0 AND 1410 AND booking_close BETWEEN 30 AND 1440 AND
  booking_duration BETWEEN 30 AND 240 AND booking_close-booking_open>=booking_duration);
ALTER TABLE reservations ADD COLUMN guest_token uuid UNIQUE;
ALTER TABLE reservations ADD COLUMN online boolean NOT NULL DEFAULT false;
CREATE INDEX reservations_usable ON reservations(table_id,starts_at,ends_at)
 WHERE state IN ('booked','arrived');
UPDATE shop SET booking_enabled=true WHERE mode='demo';
