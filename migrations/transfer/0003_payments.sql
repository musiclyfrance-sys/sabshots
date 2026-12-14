-- Paid extensions of a gallery (Stripe Checkout). A row is written as
-- "pending" when the client opens the payment page, then marked "paid" once
-- Stripe confirms it (on the way back, or by the hourly check if the client
-- closed the page). The gallery is extended in the same transaction, so a
-- payment is never counted twice. No card or personal data is kept here.
CREATE TABLE IF NOT EXISTS payments (
  id TEXT PRIMARY KEY,                 -- Stripe Checkout Session id (cs_...)
  code TEXT NOT NULL,                  -- delivery
  days INTEGER NOT NULL,               -- days bought
  amount INTEGER NOT NULL,             -- in cents
  currency TEXT NOT NULL,
  status TEXT NOT NULL,                -- pending, paid, expired
  created_at INTEGER NOT NULL,
  paid_at INTEGER
);
CREATE INDEX IF NOT EXISTS payments_by_status ON payments (status, created_at);
CREATE INDEX IF NOT EXISTS payments_by_code ON payments (code);
