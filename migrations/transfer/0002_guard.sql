-- Wrong codes per visitor (IP address). After 20 wrong codes in an hour the
-- visitor is blocked for the rest of that hour, so private links cannot be
-- found by trying codes at random. Rows older than a day are cleaned hourly.
CREATE TABLE IF NOT EXISTS guard (
  ip TEXT PRIMARY KEY,
  misses INTEGER NOT NULL,
  since INTEGER NOT NULL               -- start of the current one-hour window
);
