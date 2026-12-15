-- Add-ons bought from the delivery page share the payments table with the
-- paid extensions. "kind" tells them apart:
--   extend   days added to the gallery (days = 7, 14 or 30)
--   retouch  photos to retouch (qty = how many, items = their numbers as JSON,
--            days = how long the gallery stays open to receive them)
--   tip      a tip for Yassir (amount only)
ALTER TABLE payments ADD COLUMN kind TEXT NOT NULL DEFAULT 'extend';
ALTER TABLE payments ADD COLUMN qty INTEGER NOT NULL DEFAULT 0;
ALTER TABLE payments ADD COLUMN items TEXT;
