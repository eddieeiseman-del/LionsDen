-- Answers players typed that weren't on the list, so the answer bank can grow from real play.
CREATE TABLE IF NOT EXISTS misses (
  id INTEGER PRIMARY KEY,
  date TEXT NOT NULL,
  prompt TEXT NOT NULL,
  raw TEXT NOT NULL,
  player TEXT,
  created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS misses_by_time ON misses(created_at);
