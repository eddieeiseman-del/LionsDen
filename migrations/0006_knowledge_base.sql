-- Knowledge-base answers (built ahead of time from Wikidata, dictionaries and word-frequency
-- lists by `npm run kb:build`): where each came from and how familiar it is.
-- origin: NULL for live/seeder answers; 'kb:<source>' for knowledge-base answers.
-- popularity: familiarity signal used to pre-score the tier (Wikipedia language editions for
-- people/places/things, word frequency for words). Higher = more familiar.
ALTER TABLE bank_answers ADD COLUMN origin TEXT;
ALTER TABLE bank_answers ADD COLUMN popularity REAL;
CREATE INDEX IF NOT EXISTS bank_answers_by_popularity ON bank_answers(question_key, popularity);
