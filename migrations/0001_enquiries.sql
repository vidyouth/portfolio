-- Every contact-form enquiry, kept permanently.
CREATE TABLE enquiries (
  id            TEXT PRIMARY KEY,               -- UUID
  created_at    TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  name          TEXT NOT NULL,
  email         TEXT NOT NULL,
  subject       TEXT NOT NULL,
  message       TEXT NOT NULL,
  lens          TEXT,                           -- which resume lens the visitor was on
  ip_hash       TEXT NOT NULL,                  -- salted SHA-256, never the raw IP
  user_agent    TEXT,
  notified      INTEGER NOT NULL DEFAULT 0,     -- email to me sent
  acknowledged  INTEGER NOT NULL DEFAULT 0      -- auto-reply to visitor sent
);

CREATE INDEX idx_enquiries_ip_time ON enquiries (ip_hash, created_at);
CREATE INDEX idx_enquiries_created ON enquiries (created_at);
