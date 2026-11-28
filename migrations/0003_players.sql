-- Nicknames for the leaderboard and sync codes for moving history between devices.
CREATE TABLE IF NOT EXISTS players (
  id TEXT PRIMARY KEY,
  code TEXT NOT NULL UNIQUE,
  nickname TEXT,
  created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS runs_by_player ON runs(player, completed);
