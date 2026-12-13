-- Photo delivery tool (/transfer). D1 database "sabshots-transfer".
CREATE TABLE IF NOT EXISTS sessions (
  code TEXT PRIMARY KEY,               -- secret code used in /transfer/<code>
  client_name TEXT NOT NULL,
  session_type TEXT NOT NULL,          -- solo | couple | proposal | honeymoon | family | friends | birthday
  source TEXT NOT NULL,                -- gyg | airbnb | direct
  lang TEXT,                           -- language of the WhatsApp message (null = English)
  phone TEXT,                          -- optional WhatsApp number of the client
  letter TEXT,                         -- full custom letter (null = template of the session type)
  note TEXT,                           -- optional personal line added under the template
  shoot_date TEXT,                     -- YYYY-MM-DD, optional
  cover_idx INTEGER,
  status TEXT NOT NULL DEFAULT 'draft',-- draft | active | deleted
  created_at INTEGER NOT NULL,
  activated_at INTEGER,
  expires_at INTEGER,                  -- end of free access (activation + 7 days)
  grace_until INTEGER,                 -- automatic deletion date (expiry + 7 days)
  deleted_at INTEGER,
  photo_count INTEGER NOT NULL DEFAULT 0,
  total_bytes INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS photos (
  code TEXT NOT NULL,
  idx INTEGER NOT NULL,                -- 1, 2, 3... order in the gallery
  name TEXT NOT NULL,                  -- original file name
  size INTEGER NOT NULL,               -- bytes of the original
  crc32 INTEGER NOT NULL,              -- computed in the admin browser, used by the ZIP stream
  width INTEGER,
  height INTEGER,
  created_at INTEGER NOT NULL,
  PRIMARY KEY (code, idx)
);

CREATE TABLE IF NOT EXISTS events (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  code TEXT NOT NULL,
  type TEXT NOT NULL,                  -- open | zip | save | download | review | offer | reopen ...
  meta TEXT,
  device TEXT,                         -- ios | android | desktop
  lang TEXT,
  at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS events_by_code ON events (code, at);
