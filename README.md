# Nittillion 🦁

**An unofficial daily Penn State trivia game.** Seven prompts a day, 25 seconds each. Every answer walks your lion across a pixel campus: obvious answers barely get you out of the dorms; rare ones carry you past the HUB, Pattee Library, Old Main, the Creamery and Beaver Stadium to the summit of Mount Nittany.

> Unofficial fan project. Not affiliated with, endorsed by, or sponsored by The Pennsylvania State University. All artwork is original and generic: no university logos, seals, wordmarks or official marks.

Built on [OpenKrillion](https://github.com/VulcanEon/openkrillion.com-service) (MIT). Not affiliated with krillion.io.

## How it plays

| Tier | Points | Meaning |
|---|---|---|
| 🎒 Freshman | 10 | The answer everyone blurts out |
| 🤓 Overthinker | 15 | The "obscure" answer half the class thought of |
| 📚 Upperclass | 30 | Solid |
| 🎓 Dean's List | 60 | Uncommon |
| 🏛️ Alumni | 85 | Deep knowledge |
| 🦁 Legend | 100 | The one hand-picked gem per prompt |

Every point is 10 steps along the route. A perfect 700 reaches the Mount Nittany summit at 7,000 steps. The route and its stops are defined in `STOPS` in `public/campus.mjs`. You get one daily walk, plus unlimited practice walks, a local logbook, streak-unlocked walking buddies, and a shareable result.

## Leaderboard, percentiles and sync codes

- After each answer the card shows what share of today's walkers gave the same answer; the answer sheet shows it for every answer, and the results show "farther than X% of walkers today" once 2+ others have finished.
- Finishers can add a nickname (2–16 letters/numbers, with a basic bad-word filter) to appear on **Today** and **All-time best** boards (menu → Leaderboard).
- Each player gets a sync code in the Logbook. Entering it on another device moves that logbook and streak over. Treat it like a password.
- To remove an inappropriate nickname: `npx wrangler d1 execute lions-den --remote --config wrangler.production.jsonc --command "UPDATE players SET nickname=NULL WHERE nickname='BadName'"`

## Run locally

Node.js 22+ and npm.

```sh
npm ci
npm run build
npm run db:local
npm run dev
```

Open http://localhost:3051.

## Edit the questions

Everything lives in **`src/puzzles.mjs`**. Each day is 7 prompts; each prompt lists answers by tier:

```js
q('Name a Penn State football head coach', {
  plankton: ['Joe Paterno|Paterno|JoePa', 'James Franklin|Franklin'],
  schooler: ['Bill O\'Brien|OBrien'],
  krillion: ['George Hoskins|Hoskins#Penn State\'s first football coach, back in 1892.'],
}),
```

- `Answer|alias|alias` lists what players might type. Matching ignores case, spaces and punctuation, and offers a correction for small typos.
- `#text` adds a quip shown when someone lands that answer.
- Exactly **one** `krillion` (Legend) answer per prompt.
- Don't give two answers the same alias (e.g. a bare last name shared by two players). `npm test` catches this.
- Add a day by appending another `day(...)` block. Days rotate in order from `launchDate` in `src/config.mjs` and wrap around when they run out. **There are 7 days now, so they repeat weekly until you add more.**

Run `npm test` after editing. It validates every prompt.

See [QUESTIONS-REVIEW.md](QUESTIONS-REVIEW.md) for the answers worth fact-checking before launch.

## Deploy (Cloudflare, free tier)

1. `npx wrangler login`
2. `npx wrangler d1 create lions-den`
3. Copy `wrangler.jsonc` to `wrangler.production.jsonc` (git-ignored). Set a Worker `name`, the new `database_id`, `SITE_URL` to your real URL, and `LOCAL_DEVELOPMENT` to `"false"`. You can drop the `assets` block: `npm run build` embeds `public/` into the Worker (`src/assets.generated.mjs`), so the deploy is a single upload.
4. Set `launchDate` in `src/config.mjs` to the day you go live, and optionally `repository` to your GitHub URL.
5. Apply the database migrations, then deploy:

```sh
npm run db:remote
npm run deploy
```

## Checks

```sh
npm test
npm run check
node scripts/play-audit.mjs http://localhost:3051 output/screens
```

`npm test` covers server scoring, duplicate protection, deadlines, pause/resume and question-bank integrity. `npm run check` scans for committed secrets. `scripts/play-audit.mjs` plays a full game in Chromium at desktop and phone sizes and saves screenshots. Set `CHROME_PATH` if Playwright's bundled browser isn't installed.

## Architecture

Cloudflare Worker (server-side timing, matching and scoring) + D1/SQLite (runs and answers) + a canvas scene and Web Audio in the browser. No accounts, analytics or third-party scripts. A random HttpOnly cookie resumes your game.

## The answer bank (Google Sheet)

Questions and answers can live in a Google Sheet instead of `src/puzzles.mjs`. Set the production variable `ANSWER_SHEET_ID` to the sheet's ID (the long part of its URL) and share the sheet as "anyone with the link can view". The Worker reads the first tab as CSV at most every 3 minutes (`src/bank.mjs`), refreshing in the background once loaded.

- Columns, matched by header name: `Day`, `#`, `Question`, `Tier`, `Answer`, `Also accept` (semicolon-separated), `Fun fact`.
- Tiers can be written as names (Freshman … Legend), ids or points.
- A day goes live only when all 7 questions have text and at least one answer. Incomplete days, unknown tiers and an unreachable sheet fall back to the built-in bank, and the problems are listed on the admin page and in `/api/health`.
- `src/puzzles.mjs` stays the fallback. To refresh it from the sheet, export the sheet as CSV and regenerate, or ask.

## Admin page

`/admin?key=…` shows where the answer bank is coming from, any sheet problems, and the answers players typed that weren't accepted (most common first, last 14 or 60 days). Set the key as a Worker secret: `npx wrangler secret put ADMIN_KEY --config wrangler.production.jsonc`. Unlisted answers are stored in the `misses` table (migration `0004_misses.sql`).

## Answer finder (grows the bank)

`tools/answer-finder.gs` is a Google Apps Script for the answer bank Sheet. It adds a **Nittillion** menu that asks Claude (`claude-opus-5-5`, with web search to check facts) for more correct answers to the questions you pick, and also offers any correct answers players typed that weren't accepted (read from `/admin/misses.json` when the admin key is set). Suggestions land in a **Suggestions** tab with tick boxes; "Add ticked" or "Add ALL" moves them into Answers, and the game picks them up within minutes. It never suggests an answer already on the list.

Setup: in the Sheet, Extensions > Apps Script, replace `Code.gs` with this file, save, reload the Sheet, then Nittillion > Settings > Set Claude API key (from console.anthropic.com; stored in the user's private script properties). Requests use the Message Batches API (half price, results in roughly 5-30 minutes, checked every 5 minutes by a timer that removes itself). The finder logs each run and its approximate cost in a **Finder log** tab. If web search is disabled for your Claude organization, enable it in the Claude Console or turn it off from the Settings menu. `tests/answer-finder.test.mjs` runs the script against a stand-in Sheet and API.

## Answer store, live checks and the seeder

Answers live in two layers, merged per question at answer time (`src/answer-store.mjs`, migration `0005_answer_store.sql`):

- **The hand-made bank** (Google Sheet, or `src/puzzles.mjs`): `seeded` answers. It stays the authority for those.
- **The answer store in D1**: `bank_answers` (one row per canonical answer: `canonical_name`, `tier`, `rarity_score`, `source`, `hit_count`) and `bank_aliases` (nicknames, abbreviations, spellings, plural forms, typos), keyed by the normalized question text so a reused question shares its answers. `source` is `seeded` (a mirror row, created when a hand-made answer is first guessed, for hit counts), `bulk_import` (from the seeder), `ai_verified` (accepted live) or `pending_review` (doesn't score until approved on `/admin`).

**Matching.** Input is normalized (case, punctuation, accents, leading "the/a/an", plural "s", common abbreviations) and checked against canonical names and aliases, with typo tolerance (Damerau-Levenshtein scaled to length), partial and prefix matches (`public/rules.mjs`).

**Unlisted answers** (`resolveUnlisted` in `src/worker.mjs`): exact lookup in the store (catches answers another server just added), then the `rejected_answers` cache, then a live check with Claude (`src/validator.mjs`: `claude-haiku-5-5`, low effort, structured output `{is_valid, canonical_name, rarity_score, reason}`; Haiku has no server-side refusal fallback, so a refusal simply counts as "couldn't check"). A valid answer is stored as `ai_verified` with the player's spelling as an alias and scores right away (tier from rarity: ≤20 Freshman, ≤40 Upperclass, ≤65 Dean's List, else Alumni; Legend stays hand-picked). An invalid one is cached so the same guess never costs another call. A failed or timed-out check rejects without caching. Turn it on by adding the Worker secret `ANTHROPIC_API_KEY`; without it the game behaves as before. Limits: `VALIDATIONS_PER_RUN` (default 10) and `VALIDATIONS_PER_DAY` (default 3000); `VALIDATOR_MODEL` overrides the model.

**Slow checks pause the clock.** Timing is judged from when an answer arrives, so an answer sent before the buzzer always counts, however long the check takes. If a check runs past 2 seconds (`CHECK_PAUSE_MS` in `public/rules.mjs`, overridable with the Worker variable of the same name) and the answer is rejected or needs a spelling confirmation, the server adds the extra time back to the round (at most 15 seconds). The player's clock freezes after 2 seconds with "still checking · clock paused", then resumes where it stopped.

**Seeder** (`npm run seed:answers`, `scripts/seed-answers.mjs`): asks Claude for the most common answers, mid-tier answers and deep cuts (50/100/100 by default) with aliases for each, drops anything already known, and writes the rest to the store. `--id d3p1`, `--question "…"`, or `--all` to backfill everything; `--apply remote|local` to write (otherwise it's a dry run that saves the plan to `output/seeds/`); `--sync-seeded` mirrors the hand-made bank into the store. Low-confidence answers go to `pending_review`. Needs `ANTHROPIC_API_KEY` locally; `--apply remote` uses wrangler with the production config.

## Knowledge base (pre-built answers, pre-scored rarity)

`npm run kb:build` fills the answer store ahead of time from reference data, so most correct answers are already accepted before anyone types them and live checks become rare:

- **Sources** (`kb/recipes.mjs`, one entry per question that suits it): Wikidata queries for people, places and things (an English Wikipedia article is required), the CMU Pronouncing Dictionary for rhymes, and an English word-frequency list for word questions.
- **Aliases**: Wikidata's alternate names, the title with any "(American football)"-style qualifier, and a person's last name when no other answer shares it.
- **Rarity, set beforehand**: familiarity is the number of Wikipedia language editions covering an entity, or how often a word is used. Within each question the most familiar 10% of new answers are Upperclass, the next 35% Dean's List, the rest Alumni (Freshman and Legend stay hand-picked). Player hit counts are recorded alongside for later tuning.
- Stored with `source = 'bulk_import'`, `origin = 'kb:wikidata' | 'kb:cmudict' | 'kb:words'` and a `popularity` value (migration `0006_knowledge_base.sql`). Large lists stay in D1 and are matched with indexed lookups (exact name or alias, then typo tolerance over keys with the same first two letters), so thousands of answers per question cost nothing extra per guess. The answer sheet shows the 100 most familiar plus a count of the rest.
- `--id d6p1` or `--all`; dry run by default, `--apply remote|local` to write. Results are cached in `output/kb-cache`. Run behind the sandbox proxy with `NODE_USE_ENV_PROXY=1` (the npm script sets it).
- Live checks (`ANTHROPIC_API_KEY`) still run for anything the knowledge base misses; set the Worker variable `LIVE_CHECKS=off` to turn them off entirely.
- **Linked questions**: questions asked in different words share one answer pool (`LINKED` in `src/answer-store.mjs`, migration `0007_linked_questions.sql`).

## Announcement

A thank-you pop-up on the start screen asking players to share the game. It shows once a day until closed, never during a walk, with a copyable link (and the phone share sheet where available). Turn it on with the Worker variable `ANNOUNCEMENT=on`; the link is `SHARE_URL` (falls back to `SITE_URL`). Remove the variable and redeploy to turn it off.
