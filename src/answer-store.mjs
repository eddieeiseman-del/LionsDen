// Answer store (D1): answers beyond the hand-edited bank, their aliases, hit counts and cached
// rejections. The hand-edited bank (Google Sheet or src/puzzles.mjs) stays the authority for
// "seeded" answers; everything here is layered on top of it per question. Schema:
// migrations/0005_answer_store.sql.
import { looseKey, normalize, distance, allowanceFor } from '../public/rules.mjs';

export const SOURCES = ['seeded', 'bulk_import', 'ai_verified', 'pending_review'];
/** Sources whose answers score. pending_review waits for approval on /admin. */
export const ACCEPTED = new Set(['bulk_import', 'ai_verified']);
// Questions asked in different words that share one answer pool (newer wording -> older one).
// Anything accepted, rejected or counted for one counts for both. Keep in sync with
// migrations/0007_linked_questions.sql if a pair is added after answers have been stored.
export const LINKED = {
  'Name a Penn State tradition': 'Name a Penn State tradition or yearly event',
  'Name a major offered by Penn State': 'Name a major or degree program offered at Penn State',
  'Name a street in/around Penn State': 'Name a street or road in State College or on campus',
  'Name a B1G mascot (current or past)': 'Name a Big Ten team nickname or mascot',
  'Name a Penn State club': 'Name a Penn State student organization',
};
const LINKED_KEYS = new Map(Object.entries(LINKED).map(([from, to]) => [normalize(from).slice(0, 200), normalize(to).slice(0, 200)]));
/** One key per question, shared across days and across linked wordings (LINKED). */
export const questionKey = text => { const key = normalize(text).slice(0, 200); return LINKED_KEYS.get(key) || key; };
/** Key for answers and aliases: case, punctuation, leading "the/a/an", plural "s" ignored. */
export const answerKey = text => looseKey(text);

/** rarity_score 1-100 -> game tier. Legend (100 points) stays a hand-picked, one-per-question answer. */
export function tierForRarity(score) {
  const s = Math.max(1, Math.min(100, Math.round(Number(score) || 50)));
  return s <= 20 ? 'plankton' : s <= 40 ? 'schooler' : s <= 65 ? 'rare' : 'deepcut';
}

// Per-isolate cache of stored answers. Other isolates see new answers within TTL; the exact
// lookup in resolveUnlisted() covers that window, so no answer is checked twice.
const TTL = 5 * 60 * 1000, cache = new Map();
export function forget(qKey) { cache.delete(qKey); }
export function clearCache() { cache.clear(); samples.clear(); }

export async function storedAnswers(env, qKey, { fresh = false } = {}) {
  const hit = cache.get(qKey);
  if (!fresh && hit && Date.now() - hit.at < TTL) return hit;
  // Knowledge-base answers (origin 'kb:…') can run to thousands per question, so they stay in the
  // database and are found with indexed lookups (storeMatch); only the smaller layers load here.
  const [answers, aliases] = await Promise.all([
    // origin IS NULL uses the (question_key, origin) index, so knowledge-base rows are never read here.
    env.DB.prepare('SELECT canonical_key,canonical_name,tier,source,quip,rarity_score,hit_count FROM bank_answers WHERE question_key=? AND origin IS NULL').bind(qKey).all(),
    env.DB.prepare('SELECT alias,alias_key,canonical_key FROM bank_aliases WHERE question_key=? AND origin IS NULL').bind(qKey).all(),
  ]);
  const entry = { at: Date.now(), answers: answers.results, aliases: aliases.results };
  cache.set(qKey, entry);
  if (cache.size > 500) cache.delete(cache.keys().next().value);
  return entry;
}

/**
 * The full answer list for a question: the hand-edited answers, plus stored aliases for them,
 * plus stored answers that score (bulk_import, ai_verified). Each answer keeps its `source`.
 */
export function mergeAnswers(base, stored) {
  const list = base.map(a => ({ ...a, aliases: [...(a.aliases || [])], source: 'seeded' }));
  const byKey = new Map();
  for (const a of list) byKey.set(answerKey(a.answer), a);
  for (const row of stored.answers) {
    if (byKey.has(row.canonical_key) || !ACCEPTED.has(row.source)) continue;
    const a = { answer: row.canonical_name, aliases: [], tier: row.tier, ...(row.quip ? { quip: row.quip } : {}), source: row.source };
    list.push(a); byKey.set(row.canonical_key, a);
  }
  for (const alias of stored.aliases) {
    const target = byKey.get(alias.canonical_key);
    if (target && !target.aliases.includes(alias.alias)) target.aliases.push(alias.alias);
  }
  return list;
}

/**
 * Match against the whole store with indexed lookups: exact name or alias first, then typo
 * tolerance over keys sharing the first two letters and a similar length. Only answers that
 * score (bulk_import, ai_verified) count. Returns a match like matchAnswer() does, or null.
 */
export async function storeMatch(env, qKey, raw) {
  const key = answerKey(raw);
  if (!key || key.length < 2) return null;
  const pick = row => ({ answer: row.canonical_name, aliases: [], tier: row.tier, ...(row.quip ? { quip: row.quip } : {}), source: row.source });
  const exact = await env.DB.prepare("SELECT b.canonical_name,b.tier,b.quip,b.source FROM bank_answers b WHERE b.question_key=?1 AND b.canonical_key=?2 AND b.source IN ('bulk_import','ai_verified') UNION ALL SELECT b.canonical_name,b.tier,b.quip,b.source FROM bank_aliases a JOIN bank_answers b ON b.question_key=a.question_key AND b.canonical_key=a.canonical_key WHERE a.question_key=?1 AND a.alias_key=?2 AND b.source IN ('bulk_import','ai_verified') LIMIT 1").bind(qKey, key).first();
  if (exact) return { ...pick(exact), correction: false };
  const allow = allowanceFor(key.length);
  if (!allow) return null;
  const lo = key.slice(0, 2), hi = lo + '\uffff', min = key.length - allow, max = key.length + allow;
  const rows = (await env.DB.prepare("SELECT b.canonical_key AS k,b.canonical_name,b.tier,b.quip,b.source FROM bank_answers b WHERE b.question_key=?1 AND b.canonical_key>=?2 AND b.canonical_key<?3 AND length(b.canonical_key) BETWEEN ?4 AND ?5 AND b.source IN ('bulk_import','ai_verified') UNION ALL SELECT a.alias_key AS k,b.canonical_name,b.tier,b.quip,b.source FROM bank_aliases a JOIN bank_answers b ON b.question_key=a.question_key AND b.canonical_key=a.canonical_key WHERE a.question_key=?1 AND a.alias_key>=?2 AND a.alias_key<?3 AND length(a.alias_key) BETWEEN ?4 AND ?5 AND b.source IN ('bulk_import','ai_verified') LIMIT 600").bind(qKey, lo, hi, min, max).all()).results;
  const scored = rows.map(r => ({ r, d: distance(key, r.k, allow) })).filter(x => x.d <= allow).sort((a, b) => a.d - b.d);
  if (!scored.length || (scored[1] && scored[1].d === scored[0].d && scored[1].r.canonical_name !== scored[0].r.canonical_name)) return null;
  return { ...pick(scored[0].r), correction: true };
}

/** The most familiar knowledge-base answers for the answer sheet, and how many there are. */
const samples = new Map();
export async function knowledgeSample(env, qKey, limit = 100) {
  const hit = samples.get(qKey);
  if (hit && Date.now() - hit.at < 30 * 60 * 1000) return hit.value;
  // Walks the (question_key, popularity) index from the top, so it reads about `limit` rows.
  const [rows, total] = await Promise.all([
    env.DB.prepare("SELECT canonical_name AS answer,tier,quip FROM bank_answers WHERE question_key=? AND popularity IS NOT NULL AND origin LIKE 'kb:%' AND source='bulk_import' ORDER BY popularity DESC LIMIT ?").bind(qKey, limit).all(),
    env.DB.prepare('SELECT total FROM kb_counts WHERE question_key=?').bind(qKey).first(),
  ]);
  const value = { answers: rows.results.map(r => ({ answer: r.answer, aliases: [], tier: r.tier, ...(r.quip ? { quip: r.quip } : {}), source: 'bulk_import' })), total: total?.total || 0 };
  samples.set(qKey, { at: Date.now(), value });
  return value;
}

/** Fresh exact lookup of an input key (alias or canonical name) for one question. */
export async function exactLookup(env, qKey, key) {
  const row = await env.DB.prepare("SELECT a.canonical_key,b.source FROM bank_aliases a LEFT JOIN bank_answers b ON b.question_key=a.question_key AND b.canonical_key=a.canonical_key WHERE a.question_key=? AND a.alias_key=? UNION ALL SELECT canonical_key,source FROM bank_answers WHERE question_key=? AND canonical_key=? LIMIT 1").bind(qKey, key, qKey, key).first();
  return row || null;
}

/** Count a correct guess. Seeded answers get a mirror row the first time they're hit. */
export function recordHit(env, qKey, questionText, answer, now = Date.now()) {
  return env.DB.prepare(`INSERT INTO bank_answers(question_key,canonical_key,canonical_name,question_text,tier,source,hit_count,quip,created_at,updated_at,last_hit_at)
    VALUES(?,?,?,?,?,?,1,?,?,?,?) ON CONFLICT(question_key,canonical_key) DO UPDATE SET hit_count=hit_count+1,last_hit_at=excluded.last_hit_at,updated_at=excluded.updated_at`)
    .bind(qKey, answerKey(answer.answer), answer.answer, questionText, answer.tier, answer.source && SOURCES.includes(answer.source) ? answer.source : 'seeded', answer.quip || null, now, now, now).run();
}

/**
 * Store a model-verified answer and the player's spelling as an alias. If the model named an
 * answer that already exists, only the alias is added (and a seeded mirror row if needed).
 */
export async function saveVerified(env, { qKey, questionText, raw, canonicalName, rarity, reason, existing, now = Date.now() }) {
  const name = existing ? existing.answer : canonicalName, key = answerKey(name), statements = [];
  statements.push(env.DB.prepare(`INSERT INTO bank_answers(question_key,canonical_key,canonical_name,question_text,tier,rarity_score,source,hit_count,reason,created_at,updated_at)
    VALUES(?,?,?,?,?,?,?,0,?,?,?) ON CONFLICT(question_key,canonical_key) DO NOTHING`)
    .bind(qKey, key, name, questionText, existing ? existing.tier : tierForRarity(rarity), existing ? null : Math.round(rarity), existing ? (existing.source || 'seeded') : 'ai_verified', reason || null, now, now));
  const rawKey = answerKey(raw);
  if (rawKey && rawKey !== key) statements.push(env.DB.prepare('INSERT OR IGNORE INTO bank_aliases(question_key,alias_key,canonical_key,alias,source,created_at) VALUES(?,?,?,?,?,?)').bind(qKey, rawKey, key, raw.slice(0, 120), 'ai_verified', now));
  await env.DB.batch(statements);
  forget(qKey);
  return key;
}

export async function cachedRejection(env, qKey, key) {
  const row = await env.DB.prepare('SELECT reason FROM rejected_answers WHERE question_key=? AND input_key=?').bind(qKey, key).first();
  if (row) await env.DB.prepare('UPDATE rejected_answers SET times=times+1,updated_at=? WHERE question_key=? AND input_key=?').bind(Date.now(), qKey, key).run();
  return row;
}
export function cacheRejection(env, qKey, key, raw, reason, now = Date.now()) {
  return env.DB.prepare('INSERT INTO rejected_answers(question_key,input_key,raw,reason,times,created_at,updated_at) VALUES(?,?,?,?,1,?,?) ON CONFLICT(question_key,input_key) DO UPDATE SET times=times+1,updated_at=excluded.updated_at')
    .bind(qKey, key, raw.slice(0, 120), (reason || '').slice(0, 300), now, now).run();
}
