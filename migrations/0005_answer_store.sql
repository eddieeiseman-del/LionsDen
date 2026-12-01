-- Answer store: every answer the game knows beyond the hand-edited bank, plus usage stats.
-- question_key is the question text, normalized (see questionKey in src/answer-store.mjs), so the
-- same question shares its answers across days. canonical_key / alias_key use looseKey()
-- from public/rules.mjs (case, punctuation, leading "the/a/an" and a plural "s" ignored).
CREATE TABLE IF NOT EXISTS bank_answers (
  question_key TEXT NOT NULL,
  canonical_key TEXT NOT NULL,
  canonical_name TEXT NOT NULL,
  question_text TEXT NOT NULL,
  tier TEXT NOT NULL,                 -- plankton … deepcut (Legend stays hand-picked)
  rarity_score INTEGER,               -- 1-100, from the model; NULL for seeded answers
  -- seeded: from the answer bank Sheet (mirrored here for hit counts and aliases; the Sheet stays the authority)
  -- bulk_import: generated ahead of time by `npm run seed:answers`
  -- ai_verified: accepted live when a player typed it and the model confirmed it
  -- pending_review: plausible but unconfirmed; not accepted until approved on /admin
  source TEXT NOT NULL CHECK (source IN ('seeded','bulk_import','ai_verified','pending_review')),
  hit_count INTEGER NOT NULL DEFAULT 0,
  quip TEXT,
  reason TEXT,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  last_hit_at INTEGER,
  PRIMARY KEY (question_key, canonical_key)
);
CREATE INDEX IF NOT EXISTS bank_answers_by_source ON bank_answers(source, created_at);

-- Other names for an answer: nicknames, abbreviations, spellings, singular/plural, common typos.
-- One alias points at one answer per question.
CREATE TABLE IF NOT EXISTS bank_aliases (
  question_key TEXT NOT NULL,
  alias_key TEXT NOT NULL,
  canonical_key TEXT NOT NULL,
  alias TEXT NOT NULL,
  source TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  PRIMARY KEY (question_key, alias_key)
);
CREATE INDEX IF NOT EXISTS bank_aliases_by_answer ON bank_aliases(question_key, canonical_key);

-- Guesses the model judged wrong, so the same wrong guess never costs a second model call.
CREATE TABLE IF NOT EXISTS rejected_answers (
  question_key TEXT NOT NULL,
  input_key TEXT NOT NULL,
  raw TEXT NOT NULL,
  reason TEXT,
  times INTEGER NOT NULL DEFAULT 1,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  PRIMARY KEY (question_key, input_key)
);

-- Model calls per run and per day, for cost limits.
ALTER TABLE runs ADD COLUMN validations INTEGER NOT NULL DEFAULT 0;
CREATE TABLE IF NOT EXISTS validation_usage (day TEXT PRIMARY KEY, calls INTEGER NOT NULL DEFAULT 0);
