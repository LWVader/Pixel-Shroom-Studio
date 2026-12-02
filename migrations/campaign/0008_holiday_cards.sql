CREATE TABLE holiday_cards (
  draft_id TEXT PRIMARY KEY,
  checkout_session TEXT UNIQUE,
  card_token TEXT UNIQUE,
  recipient TEXT NOT NULL,
  sender TEXT NOT NULL,
  greeting TEXT NOT NULL,
  theme TEXT NOT NULL,
  photo_type TEXT,
  expires_at INTEGER NOT NULL
);
CREATE INDEX holiday_cards_expiry ON holiday_cards(expires_at);

CREATE TABLE holiday_card_photo_parts (
  draft_id TEXT NOT NULL REFERENCES holiday_cards(draft_id) ON DELETE CASCADE,
  part_index INTEGER NOT NULL,
  bytes BLOB NOT NULL,
  PRIMARY KEY (draft_id, part_index)
);

CREATE TABLE holiday_card_checkout_limits (
  limiter_key TEXT NOT NULL,
  window_start INTEGER NOT NULL,
  attempts INTEGER NOT NULL,
  PRIMARY KEY (window_start, limiter_key)
);
