-- Keep running totals so busy pages read a few rows instead of every game of the day.
-- (D1's free plan allows 5 million rows read per day.)

-- A game's score and finish time, so leaderboards and percentiles don't re-add every answer.
ALTER TABLE runs ADD COLUMN score INTEGER NOT NULL DEFAULT 0;
ALTER TABLE runs ADD COLUMN finished_at INTEGER;
UPDATE runs SET
  score = (SELECT COALESCE(SUM(score), 0) FROM answers WHERE run_id = runs.id),
  finished_at = (SELECT MAX(created_at) FROM answers WHERE run_id = runs.id)
WHERE EXISTS (SELECT 1 FROM answers WHERE run_id = runs.id);
CREATE INDEX IF NOT EXISTS runs_by_day_score ON runs(date, mode, completed, score);
CREATE INDEX IF NOT EXISTS runs_by_mode_score ON runs(mode, completed, score);

-- How many daily players gave each answer, per day and round. answer = '*' holds the round's total.
CREATE TABLE IF NOT EXISTS answer_counts (
  date TEXT NOT NULL,
  round INTEGER NOT NULL,
  answer TEXT NOT NULL,
  n INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (date, round, answer)
);
INSERT OR REPLACE INTO answer_counts(date, round, answer, n)
  SELECT r.date, a.round, a.answer, COUNT(*) FROM answers a JOIN runs r ON r.id = a.run_id
  WHERE r.mode = 'daily' AND a.answer IS NOT NULL GROUP BY r.date, a.round, a.answer;
INSERT OR REPLACE INTO answer_counts(date, round, answer, n)
  SELECT r.date, a.round, '*', COUNT(*) FROM answers a JOIN runs r ON r.id = a.run_id
  WHERE r.mode = 'daily' GROUP BY r.date, a.round;

-- Knowledge-base rows are read with indexes only; tag aliases with their answer's origin.
ALTER TABLE bank_aliases ADD COLUMN origin TEXT;
UPDATE bank_aliases SET origin = (SELECT b.origin FROM bank_answers b WHERE b.question_key = bank_aliases.question_key AND b.canonical_key = bank_aliases.canonical_key);
CREATE INDEX IF NOT EXISTS bank_answers_by_origin ON bank_answers(question_key, origin);
CREATE INDEX IF NOT EXISTS bank_aliases_by_origin ON bank_aliases(question_key, origin);

-- How many knowledge-base answers each question has (shown as "+ N more" on the answer sheet).
CREATE TABLE IF NOT EXISTS kb_counts (question_key TEXT PRIMARY KEY, total INTEGER NOT NULL);
INSERT OR REPLACE INTO kb_counts(question_key, total)
  SELECT question_key, COUNT(*) FROM bank_answers WHERE origin LIKE 'kb:%' AND source = 'bulk_import' GROUP BY question_key;
