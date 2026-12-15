-- Which bank day each date played. A date is locked the first time it is played, so adding
-- days to the bank never changes today's puzzle or rewrites past days; new days play next.
CREATE TABLE IF NOT EXISTS schedule (
  date TEXT PRIMARY KEY,
  day INTEGER NOT NULL,
  created_at INTEGER NOT NULL
);
-- What already played: Days 1-16 on Nov 28 - Dec 13, then Day 1 again on Dec 14.
INSERT OR IGNORE INTO schedule(date, day, created_at) VALUES
  ('2026-11-28',1,0),('2026-11-29',2,0),('2026-11-30',3,0),('2026-12-01',4,0),('2026-12-02',5,0),
  ('2026-12-03',6,0),('2026-12-04',7,0),('2026-12-05',8,0),('2026-12-06',9,0),('2026-12-07',10,0),
  ('2026-12-08',11,0),('2026-12-09',12,0),('2026-12-10',13,0),('2026-12-11',14,0),('2026-12-12',15,0),
  ('2026-12-13',16,0),('2026-12-14',1,0);
