import { SITE } from './config.mjs';
import { homePage, infoPage } from './html.mjs';
import { loadBank, currentBank, bankVersion, bankStatus } from './bank.mjs';
import { TIERS, normalize, looseKey, matchAnswer, etDate, resetAt, ROUND_MS, PREVIEW_MS, stopFor } from '../public/rules.mjs';
import { questionKey, answerKey, storedAnswers, mergeAnswers, exactLookup, recordHit, saveVerified, cachedRejection, cacheRejection, tierForRarity, forget, storeMatch, knowledgeSample } from './answer-store.mjs';
import { validateAnswer, validatorEnabled } from './validator.mjs';

const cache = new Map();
const json = (data, status = 200, extra = {}) => Response.json(data, { status, headers: { 'Cache-Control': 'no-store', ...extra } });
const fail = (message, status = 400) => json({ error: message }, status);
const playerId = request => request.headers.get('Cookie')?.match(/(?:^|;\s*)ld_player=([a-f0-9-]{36})/)?.[1];
function headers(response, additional = {}) {
  const h = new Headers(response.headers);
  for (const [k, v] of Object.entries({ 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'strict-origin-when-cross-origin', 'Permissions-Policy': 'camera=(), microphone=(), geolocation=()', 'X-Frame-Options': 'SAMEORIGIN', ...additional })) h.set(k, v);
  return new Response(response.body, { status: response.status, headers: h });
}
// Day N of the rotation is bank[(N-1) % length]; the bank is the answer sheet when one is set (src/bank.mjs).
export function dayNumberFor(date, launch = SITE.launchDate) {
  return Math.max(1, Math.round((Date.parse(date) - Date.parse(launch)) / 86400000) + 1);
}
export function puzzleFor(date) {
  const key = `${bankVersion()}|${date}`;
  if (cache.has(key)) return cache.get(key);
  const bank = currentBank(), dayNumber = dayNumberFor(date), prompts = bank[(dayNumber - 1) % bank.length];
  const puzzle = { date, dayNumber, source: SITE.name, prompts };
  cache.set(key, puzzle);
  if (cache.size > 64) cache.delete(cache.keys().next().value);
  return puzzle;
}
function promptDTO(puzzle) {
  return { date: puzzle.date, dayNumber: puzzle.dayNumber, source: puzzle.source, resetsAt: resetAt(puzzle.date), prompts: puzzle.prompts.map(({ id, text }) => ({ id, text })) };
}
async function state(env, run) {
  const results = (await env.DB.prepare('SELECT round,raw_answer AS rawAnswer,answer,tier,score FROM answers WHERE run_id=? ORDER BY round').bind(run.id).all()).results;
  const puzzle = puzzleFor(run.date);
  return { ...promptDTO(puzzle), runId: run.id, mode: run.mode, round: run.next_round, roundStart: run.round_start, pausedAt: run.paused_at || null, serverNow: Date.now(), completed: !!run.completed, results, score: results.reduce((s, r) => s + r.score, 0) };
}
async function ownRun(env, id, player) {
  if (!/^[a-f0-9-]{36}$/.test(id || '')) return null;
  return env.DB.prepare('SELECT * FROM runs WHERE id=? AND player=?').bind(id, player || '').first();
}
async function limit(env, request, player) {
  const window = Math.floor(Date.now() / 60000);
  const raw = `${player || ''}|${request.headers.get('CF-Connecting-IP') || 'local'}|${window}`;
  const key = [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(raw)))].map(x => x.toString(16).padStart(2, '0')).join('');
  const count = await env.DB.prepare('INSERT INTO rate_limits(key,window,count) VALUES(?,?,1) ON CONFLICT(key,window) DO UPDATE SET count=count+1 RETURNING count').bind(key, window).first();
  if (count.count === 1) await env.DB.prepare('DELETE FROM rate_limits WHERE window<?').bind(window - 5).run();
  return count.count <= 100;
}

// --- Players: nicknames for the leaderboard, sync codes for other devices ---
const CODE_CHARS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const newCode = () => { const s = [...crypto.getRandomValues(new Uint8Array(10))].map(x => CODE_CHARS[x % CODE_CHARS.length]).join(''); return s.slice(0, 5) + '-' + s.slice(5); };
export const normalizeCode = v => { const s = String(v ?? '').toUpperCase().replace(/[^A-Z0-9]/g, ''); return s.length === 10 ? s.slice(0, 5) + '-' + s.slice(5) : null; };
const BLOCKED = /(fuck|shit|cunt|nigg|fag|bitch|whore|slut|rape|nazi|hitler|kike|spic|chink|retard|cock|pussy|penis|vagina|porn|dick)/i;
export function cleanName(value) {
  const name = String(value ?? '').normalize('NFKC').replace(/\s+/g, ' ').trim();
  if (!/^[A-Za-z0-9 _.'-]{2,16}$/.test(name) || BLOCKED.test(name.replace(/[^a-z]/gi, ''))) return null;
  return name;
}
async function profile(env, player) {
  let row = await env.DB.prepare('SELECT * FROM players WHERE id=?').bind(player).first();
  for (let i = 0; !row && i < 3; i++) {
    await env.DB.prepare('INSERT OR IGNORE INTO players(id,code,created_at) VALUES(?,?,?)').bind(player, newCode(), Date.now()).run();
    row = await env.DB.prepare('SELECT * FROM players WHERE id=?').bind(player).first();
  }
  return row;
}
async function me(env, player) {
  const row = await profile(env, player);
  const history = (await env.DB.prepare("SELECT r.id AS runId,r.date,r.mode,COALESCE(SUM(a.score),0) AS score FROM runs r LEFT JOIN answers a ON a.run_id=r.id WHERE r.player=? AND r.completed=1 GROUP BY r.id ORDER BY r.date DESC,r.created_at DESC LIMIT 400").bind(player).all()).results;
  return { player: true, nickname: row.nickname || null, code: row.code, history: history.map(h => ({ ...h, dayNumber: dayNumberFor(h.date) })) };
}
const cookie = (id, url) => `ld_player=${id}; Path=/; HttpOnly; SameSite=Lax; Max-Age=31536000${url.protocol === 'https:' ? '; Secure' : ''}`;
const board = (rows, player) => rows.map((r, i) => ({ rank: i + 1, name: r.nickname, score: r.score, stop: stopFor(r.score * 10).name, ...(r.date ? { date: r.date } : {}), you: r.player === player }));
async function leaderboard(env, date, player) {
  const finishers = (await env.DB.prepare("SELECT COUNT(*) AS n FROM runs WHERE date=? AND mode='daily' AND completed=1").bind(date).first()).n;
  const today = (await env.DB.prepare("SELECT p.nickname,r.player,SUM(a.score) AS score,MAX(a.created_at) AS finished FROM runs r JOIN answers a ON a.run_id=r.id JOIN players p ON p.id=r.player WHERE r.date=? AND r.mode='daily' AND r.completed=1 AND p.nickname IS NOT NULL GROUP BY r.id ORDER BY score DESC,finished ASC LIMIT 25").bind(date).all()).results;
  const best = (await env.DB.prepare("SELECT p.nickname,r.player,r.date,SUM(a.score) AS score FROM runs r JOIN answers a ON a.run_id=r.id JOIN players p ON p.id=r.player WHERE r.mode='daily' AND r.completed=1 AND p.nickname IS NOT NULL GROUP BY r.id ORDER BY score DESC,r.date ASC LIMIT 300").bind().all()).results;
  const seen = new Set(), allTime = best.filter(r => !seen.has(r.player) && seen.add(r.player)).slice(0, 25);
  return { date, finishers, today: board(today, player), allTime: board(allTime, player) };
}
async function answerShare(env, date, round, answer) {
  const row = await env.DB.prepare("SELECT COUNT(*) AS total,SUM(CASE WHEN a.answer=? THEN 1 ELSE 0 END) AS same FROM answers a JOIN runs r ON r.id=a.run_id WHERE r.date=? AND r.mode='daily' AND a.round=?").bind(answer, date, round).first();
  return row?.total ? { percent: Math.round((row.same || 0) / row.total * 100), same: row.same || 0, total: row.total } : null;
}
async function api(request, env, url, ctx) {
  await loadBank(env, ctx);
  const date = etDate(), path = url.pathname, player = playerId(request);
  if (request.method === 'GET' && path === '/api/today') return json(promptDTO(puzzleFor(date)));
  if (request.method === 'GET' && path === '/api/health') return json({ ok: true, name: SITE.name, database: !!(await env.DB.prepare('SELECT 1 AS ok').first()), bank: bankStatus() });
  if (request.method === 'GET' && path === '/api/state') {
    const run = await ownRun(env, url.searchParams.get('run'), player);
    return run ? json(await state(env, run)) : fail('Walk not found on this browser.', 404);
  }
  if (request.method === 'GET' && path === '/api/review') {
    const run = await ownRun(env, url.searchParams.get('run'), player);
    if (!run?.completed) return fail('Finish your walk before opening the answer sheet.', 403);
    const puzzle = puzzleFor(run.date);
    const population = (await env.DB.prepare("SELECT r.id,SUM(a.score) AS score FROM runs r JOIN answers a ON a.run_id=r.id WHERE r.date=? AND r.mode='daily' AND r.completed=1 GROUP BY r.id").bind(run.date).all()).results;
    const own = await state(env, run);
    const others = population.filter(p => p.id !== run.id);
    const dist = Array.from({ length: 71 }, () => 0);
    others.forEach(p => dist[Math.min(70, Math.floor(p.score / 10))]++);
    const said = (await env.DB.prepare("SELECT a.round,a.answer,COUNT(*) AS n FROM answers a JOIN runs r ON r.id=a.run_id WHERE r.date=? AND r.mode='daily' GROUP BY a.round,a.answer").bind(run.date).all()).results;
    const totals = Array(7).fill(0); said.forEach(x => totals[x.round] += x.n);
    const pct = (round, answer) => { const n = said.find(x => x.round === round && x.answer === answer)?.n || 0; return totals[round] ? Math.round(n / totals[round] * 100) : null; };
    // The answer sheet: hand-made and stored answers, plus the most familiar knowledge-base ones.
    const lists = await Promise.all(puzzle.prompts.map(async p => {
      const qKey = questionKey(p.text), list = mergeAnswers(p.answers, await storedAnswers(env, qKey)), kb = await knowledgeSample(env, qKey);
      const seen = new Set(list.map(a => answerKey(a.answer))), extra = kb.answers.filter(a => !seen.has(answerKey(a.answer)));
      return { list: [...list, ...extra], more: Math.max(0, kb.total - extra.length - (kb.answers.length - extra.length)) };
    }));
    return json({ prompts: puzzle.prompts.map((p, round) => ({ ...p, players: totals[round], more: lists[round].more, answers: lists[round].list.map(a => ({ ...a, score: TIERS[a.tier].score, percent: pct(round, a.answer) })).sort((a,b) => b.score - a.score || a.answer.localeCompare(b.answer)) })), population: others.length, betterThan: others.length >= 2 ? Math.round(others.filter(p => p.score < own.score).length / others.length * 100) : null, dist });
  }
  if (request.method === 'GET' && path === '/api/me') return json(player ? await me(env, player) : { player: false });
  if (request.method === 'GET' && path === '/api/leaderboard') return json(await leaderboard(env, date, player));
  if (request.method !== 'POST') return fail('Unknown endpoint.', 404);
  if (request.headers.get('Origin') && request.headers.get('Origin') !== url.origin) return fail('Cross-origin requests are not accepted.', 403);
  if (Number(request.headers.get('Content-Length') || 0) > 8000) return fail('Request is too large.', 413);
  if (!await limit(env, request, player)) return fail('Too many requests. Take a breath and try again.', 429);
  let data; try { const raw = await request.text(); if (raw.length > 8000) return fail('Request is too large.', 413); data = JSON.parse(raw); } catch { return fail('Invalid request.'); }
  if (!data || typeof data !== 'object' || Array.isArray(data)) return fail('Invalid request.');
  if (path === '/api/start') {
    const id = player || crypto.randomUUID(), mode = data.practice === true ? 'practice' : 'daily';
    const puzzle = puzzleFor(date);
    let run = mode === 'daily' ? await env.DB.prepare("SELECT * FROM runs WHERE player=? AND date=? AND mode='daily'").bind(id, date).first() : null;
    if (!run) {
      const rid = crypto.randomUUID();
      await env.DB.prepare('INSERT OR IGNORE INTO runs(id,player,date,mode,round_start,created_at) VALUES(?,?,?,?,?,?)').bind(rid, id, date, mode, Date.now() + PREVIEW_MS, Date.now()).run();
      run = mode === 'daily' ? await env.DB.prepare("SELECT * FROM runs WHERE player=? AND date=? AND mode='daily'").bind(id,date).first() : await ownRun(env,rid,id);
    }
    return json(await state(env, run), 200, { 'Set-Cookie': cookie(id, url) });
  }
  if (path === '/api/pause') {
    const run = await ownRun(env,data.runId,player);
    if (!run) return fail('Walk not found.',404);
    if (data.paused === true && !run.completed && run.round_start !== null && !run.paused_at && Date.now() <= run.round_start + ROUND_MS) {
      await env.DB.prepare('UPDATE runs SET paused_at=? WHERE id=? AND paused_at IS NULL').bind(Date.now(),run.id).run();
    } else if (data.paused === false && run.paused_at) {
      await env.DB.prepare('UPDATE runs SET round_start=round_start+?-paused_at,paused_at=NULL WHERE id=? AND paused_at IS NOT NULL').bind(Date.now(),run.id).run();
    }
    return json(await state(env,await ownRun(env,run.id,player)));
  }
  if (path === '/api/next') {
    const run = await ownRun(env, data.runId, player);
    if (!run) return fail('Walk not found.',404);
    if (run.paused_at) return fail('Close the menu to resume your walk.',409);
    if (!run.completed && run.round_start === null) await env.DB.prepare('UPDATE runs SET round_start=? WHERE id=? AND round_start IS NULL AND completed=0').bind(Date.now()+PREVIEW_MS,run.id).run();
    return json(await state(env, await ownRun(env,run.id,player)));
  }
  if (path === '/api/answer') {
    const run = await ownRun(env,data.runId,player);
    if (!run) return fail('Walk not found.',404);
    if (run.paused_at) return fail('Close the menu to resume your walk.',409);
    if (run.completed || run.round_start === null || data.round !== run.next_round) return json({ state: await state(env, run), alreadyScored: true });
    if (Date.now() < run.round_start && env.LOCAL_DEVELOPMENT !== 'true') return fail('The answer window has not opened yet.',409);
    const puzzle = puzzleFor(run.date), prompt = puzzle.prompts[run.next_round];
    const raw = typeof data.answer === 'string' ? data.answer.trim().slice(0,256) : '';
    const late = Date.now() > run.round_start + ROUND_MS;
    // A small network grace period applies only to the client's timed submission.
    // A late manual request cannot revive an expired answer window.
    const timely = !late || (data.timeout === true && Date.now() <= run.round_start + ROUND_MS + 1500);
    const qKey = questionKey(prompt.text), answers = mergeAnswers(prompt.answers, await storedAnswers(env, qKey));
    let match = raw && timely ? matchAnswer(raw, answers) : null;
    // Then the full answer store (knowledge base included), then, last, a live model check.
    if (!match && raw && timely) match = await storeMatch(env, qKey, raw);
    if (!match && raw && timely) match = await resolveUnlisted(env, run, prompt, qKey, answers, raw);
    // Answers nobody could confirm are kept so the bank can grow from what players really type.
    if (!match && raw && timely) await env.DB.prepare('INSERT INTO misses(date,prompt,raw,player,created_at) VALUES(?,?,?,?,?)').bind(run.date, prompt.text, raw.slice(0, 120), player || null, Date.now()).run().catch(e => console.error('miss log failed:', e.message));
    if (!match && raw && !late && !data.timeout) return json({ rejected: true, message: `“${raw}”: not on our list. try again` });
    if (match?.correction && data.confirm !== true && !late && !data.timeout && data.previewCorrection !== false) return json({ correction: match.answer, original: raw });
    const result = { round: run.next_round, rawAnswer: raw || null, answer: match?.answer || null, tier: match?.tier || null, score: match ? TIERS[match.tier].score : 0, quip: match?.quip || (match?.verified ? 'Not on our list yet, but it checks out. Added!' : null), promptText: prompt.text, ...(match?.verified ? { verified: true } : {}) };
    const now = Date.now();
    await env.DB.batch([
      env.DB.prepare('INSERT OR IGNORE INTO answers(run_id,round,raw_answer,answer,tier,score,created_at) SELECT id,?,?,?,?,?,? FROM runs WHERE id=? AND next_round=? AND round_start IS NOT NULL AND completed=0').bind(result.round,result.rawAnswer,result.answer,result.tier,result.score,now,run.id,result.round),
      env.DB.prepare('UPDATE runs SET next_round=?,round_start=NULL,completed=? WHERE id=? AND next_round=? AND EXISTS(SELECT 1 FROM answers WHERE run_id=? AND round=?)').bind(result.round+1,result.round===6?1:0,run.id,result.round,run.id,result.round),
    ]);
    const fresh = await state(env, await ownRun(env,run.id,player));
    const accepted = fresh.results.find(r => r.round === result.round);
    if (match && accepted?.answer === match.answer) later(ctx, recordHit(env, qKey, prompt.text, match).catch(e => console.error('hit count failed:', e.message)));
    const share = accepted?.answer ? await answerShare(env, run.date, result.round, accepted.answer) : null;
    return json({ result: { ...result, ...accepted, share }, state: fresh });
  }
  if (path === '/api/me/name') {
    if (!player) return fail('Play a round first.', 403);
    const nickname = cleanName(data.nickname);
    if (!nickname) return fail('Use 2–16 letters or numbers, and keep it friendly.');
    await profile(env, player);
    await env.DB.prepare('UPDATE players SET nickname=? WHERE id=?').bind(nickname, player).run();
    return json(await me(env, player));
  }
  if (path === '/api/me/restore') {
    const code = normalizeCode(data.code), row = code && await env.DB.prepare('SELECT id FROM players WHERE code=?').bind(code).first();
    if (!row) return fail('That code didn’t match. Check it and try again.', 404);
    return json({ ok: true }, 200, { 'Set-Cookie': cookie(row.id, url) });
  }
  if (path === '/api/feedback') {
    if (!player) return fail('Play a round first.',403);
    const text = String(data.text || '').trim().slice(0,1000), kind = data.kind === 'suggestion' ? 'suggestion' : 'rating';
    if (!text) return fail('Please enter a message.');
    const existing = await env.DB.prepare('SELECT COUNT(*) AS n FROM feedback WHERE player=? AND date=?').bind(player,date).first();
    if (existing.n >= 3) return fail('Thanks — enough feedback for today.',429);
    await env.DB.prepare('INSERT INTO feedback(player,date,kind,text,created_at) VALUES(?,?,?,?,?)').bind(player,date,kind,text,Date.now()).run();
    return json({ ok:true });
  }
  return fail('Unknown endpoint.',404);
}
// Production serves public/ from files embedded at build time (see scripts/build.mjs).
async function embedded(path) {
  const { FILES } = await import('./assets.generated.mjs');
  const file = FILES[path];
  if (!file) return new Response('Not found', { status: 404 });
  return new Response(Uint8Array.from(atob(file[1]), c => c.charCodeAt(0)), { headers: { 'Content-Type': file[0] } });
}
const later = (ctx, promise) => ctx?.waitUntil ? ctx.waitUntil(promise) : promise;
const limitOf = (value, fallback) => { const n = parseInt(value, 10); return n >= 0 ? n : fallback; };

/**
 * An answer the matcher didn't find: check the store again (another server may have just added
 * it), then the rejection cache, then ask the model. Returns a match or null.
 */
async function resolveUnlisted(env, run, prompt, qKey, answers, raw) {
  const key = looseKey(raw);
  if (!key || key.length < 2 || raw.length > 80) return null;
  const known = await exactLookup(env, qKey, key);
  if (known && known.source !== 'pending_review') {
    const list = mergeAnswers(prompt.answers, await storedAnswers(env, qKey, { fresh: true }));
    const hit = list.find(a => answerKey(a.answer) === known.canonical_key);
    if (hit) return { ...hit, correction: false };
  }
  if (known || env.LIVE_CHECKS === 'off' || await cachedRejection(env, qKey, key) || !validatorEnabled(env)) return null;
  // Cost limits: per run and per day.
  if ((run.validations || 0) >= limitOf(env.VALIDATIONS_PER_RUN, 10)) return null;
  const day = await env.DB.prepare('INSERT INTO validation_usage(day,calls) VALUES(?,1) ON CONFLICT(day) DO UPDATE SET calls=calls+1 RETURNING calls').bind(run.date).first();
  if (day.calls > limitOf(env.VALIDATIONS_PER_DAY, 3000)) return null;
  await env.DB.prepare('UPDATE runs SET validations=validations+1 WHERE id=?').bind(run.id).run();
  const verdict = await validateAnswer(env, prompt.text, raw, answers.map(a => a.answer));
  if (!verdict) return null;
  if (!verdict.is_valid) { await cacheRejection(env, qKey, key, raw, verdict.reason); return null; }
  const canonicalKey = answerKey(verdict.canonical_name);
  const existing = answers.find(a => answerKey(a.answer) === canonicalKey || (a.aliases || []).some(x => answerKey(x) === canonicalKey));
  await saveVerified(env, { qKey, questionText: prompt.text, raw, canonicalName: verdict.canonical_name, rarity: verdict.rarity_score, reason: verdict.reason, existing });
  return existing ? { ...existing, correction: false, verified: true } : { answer: verdict.canonical_name, aliases: [raw], tier: tierForRarity(verdict.rarity_score), source: 'ai_verified', correction: false, verified: true };
}

// Private page for the game's owner: answer-bank status and the most common unlisted answers.
async function admin(env, url, request) {
  const form = request?.method === 'POST' ? await request.formData() : null;
  const key = (form ? form.get('key') : url.searchParams.get('key')) || '', expected = env.ADMIN_KEY || '';
  const page = body => new Response(`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Nittillion admin</title><style>body{font:15px/1.5 system-ui,sans-serif;max-width:900px;margin:0 auto;padding:24px 16px;background:#f6f8fc;color:#0b2150}h1{font-size:24px}h2{font-size:17px;margin:28px 0 6px}table{border-collapse:collapse;width:100%;background:#fff}td,th{padding:5px 10px;border-bottom:1px solid #dde4f0;text-align:left}th{background:#0b2150;color:#fff;font-weight:600}td.n{text-align:right;width:70px}.muted{color:#5b6b88}.warn{background:#fff4d6;padding:10px 14px;border-radius:8px}a{color:#1e4fa0}</style></head><body>${body}</body></html>`, { status: 200, headers: { 'Content-Type': 'text/html; charset=utf-8' } });
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const same = (a, b) => a.length === b.length && [...a].reduce((d, c, i) => d | (c.charCodeAt(0) ^ b.charCodeAt(i)), 0) === 0;
  if (!expected || !same(key, expected)) {
    // The JSON feed and form posts need the key; the page itself shows a password box,
    // so passwords with symbols work without hand-encoding the address.
    if (form || url.pathname.endsWith('.json') || !expected) return new Response('Not found', { status: 404 });
    return page(`<h1>Nittillion admin</h1>${key ? '<p class="warn">That password didn\'t match. Check for extra spaces or a different capital letter.</p>' : ''}<form method="get" action="/admin"><p><label>Admin password (the ADMIN_KEY secret in Cloudflare)<br><input type="password" name="key" autocomplete="current-password" style="width:100%;max-width:420px;padding:8px;font:inherit" autofocus></label></p><p><button style="padding:8px 18px;font:inherit">Open</button></p></form>`);
  }
  if (form) {
    // Review actions on stored answers: approve a pending one, or remove one.
    const q = String(form.get('q') || ''), a = String(form.get('a') || ''), action = form.get('action'), now = Date.now();
    if (action === 'approve') await env.DB.prepare("UPDATE bank_answers SET source='bulk_import',updated_at=? WHERE question_key=? AND canonical_key=? AND source='pending_review'").bind(now, q, a).run();
    if (action === 'remove') await env.DB.batch([
      env.DB.prepare("DELETE FROM bank_aliases WHERE question_key=? AND canonical_key=? AND source<>'seeded'").bind(q, a),
      env.DB.prepare("DELETE FROM bank_answers WHERE question_key=? AND canonical_key=? AND source<>'seeded'").bind(q, a),
      env.DB.prepare("INSERT INTO rejected_answers(question_key,input_key,raw,reason,times,created_at,updated_at) VALUES(?,?,?,'Removed by admin',0,?,?) ON CONFLICT(question_key,input_key) DO UPDATE SET reason='Removed by admin',updated_at=excluded.updated_at").bind(q, a, a, now, now),
    ]);
    forget(q);
    return new Response(null, { status: 303, headers: { Location: `/admin?key=${encodeURIComponent(key)}#store` } });
  }
  const days = Math.min(60, Math.max(1, parseInt(url.searchParams.get('days'), 10) || 14)), since = Date.now() - days * 86400000;
  const rows = (await env.DB.prepare("SELECT prompt, LOWER(TRIM(raw)) AS answer, COUNT(*) AS tries, COUNT(DISTINCT player) AS players, MAX(date) AS last FROM misses WHERE created_at>? GROUP BY prompt, LOWER(TRIM(raw)) ORDER BY prompt, tries DESC").bind(since).all()).results;
  // The answer finder in the Sheet reads this to suggest what players typed.
  if (url.pathname.endsWith('.json')) return Response.json({ days, misses: rows.map(r => ({ prompt: r.prompt, answer: r.answer, tries: r.tries, players: r.players })) });
  const byPrompt = new Map(); for (const r of rows) { if (!byPrompt.has(r.prompt)) byPrompt.set(r.prompt, []); if (byPrompt.get(r.prompt).length < 40) byPrompt.get(r.prompt).push(r); }
  const status = bankStatus(), sheet = env.ANSWER_SHEET_ID ? `https://docs.google.com/spreadsheets/d/${esc(env.ANSWER_SHEET_ID)}/edit` : null;
  const counts = (await env.DB.prepare('SELECT source, COUNT(*) AS n, SUM(hit_count) AS hits FROM bank_answers GROUP BY source').bind().all()).results;
  const count = s => counts.find(c => c.source === s) || { n: 0, hits: 0 };
  const recent = (await env.DB.prepare("SELECT b.question_key,b.canonical_key,b.canonical_name,b.question_text,b.tier,b.rarity_score,b.hit_count,b.source,b.reason,(SELECT GROUP_CONCAT(alias,', ') FROM bank_aliases x WHERE x.question_key=b.question_key AND x.canonical_key=b.canonical_key) AS aliases FROM bank_answers b WHERE b.source IN ('ai_verified','pending_review') ORDER BY b.source='pending_review' DESC, b.created_at DESC LIMIT 150").bind().all()).results;
  const rejectedCount = (await env.DB.prepare('SELECT COUNT(*) AS n, SUM(times) AS t FROM rejected_answers').bind().first()) || { n: 0, t: 0 };
  const button = (r, action, label) => `<form method="post" style="display:inline"><input type="hidden" name="key" value="${esc(key)}"><input type="hidden" name="q" value="${esc(r.question_key)}"><input type="hidden" name="a" value="${esc(r.canonical_key)}"><button name="action" value="${action}">${label}</button></form>`;
  const store = `<h2 id="store">Answer store</h2>
<p>${count('seeded').n.toLocaleString('en-US')} hand-made answers have been guessed (${(count('seeded').hits || 0).toLocaleString('en-US')} times). Added automatically: <b>${count('bulk_import').n.toLocaleString('en-US')}</b> by the seeder, <b>${count('ai_verified').n.toLocaleString('en-US')}</b> verified live, <b>${count('pending_review').n.toLocaleString('en-US')}</b> waiting for review. ${(rejectedCount.n || 0).toLocaleString('en-US')} wrong guesses are cached (asked ${(rejectedCount.t || 0).toLocaleString('en-US')} times).</p>
${recent.length ? `<table><tr><th>Answer</th><th>Question</th><th class="n">Rarity</th><th class="n">Hits</th><th>Why</th><th></th></tr>${recent.map(r => `<tr><td><b>${esc(r.canonical_name)}</b>${r.aliases ? `<br><span class="muted">${esc(r.aliases)}</span>` : ''}${r.source === 'pending_review' ? '<br><i>waiting for review</i>' : ''}</td><td>${esc(r.question_text)}</td><td class="n">${r.rarity_score ?? ''}</td><td class="n">${r.hit_count}</td><td class="muted">${esc(r.reason || '')}</td><td>${r.source === 'pending_review' ? button(r, 'approve', 'Approve') + ' ' : ''}${button(r, 'remove', 'Remove')}</td></tr>`).join('')}</table>` : '<p class="muted">No answers added automatically yet.</p>'}`;
  return page(`<h1>Nittillion admin</h1>
<p>Answer bank: <b>${status.source === 'sheet' ? 'your Google Sheet' : 'built-in questions'}</b>, ${status.days} days, ${status.answers.toLocaleString('en-US')} answers${status.checkedAt ? `, checked ${Math.round((Date.now() - status.checkedAt) / 60000)} min ago` : ''}.${sheet ? ` <a href="${sheet}">Open the sheet</a>.` : ''}</p>
${status.problems.length ? `<div class="warn"><b>Sheet problems</b><br>${status.problems.map(esc).join('<br>')}</div>` : ''}
${store}
<h2>Answers nobody could confirm</h2>
<p class="muted">Below: answers players typed in the last ${days} days that weren't on the list, most common first. Add the good ones to the sheet. <a href="?key=${esc(key)}&days=${days === 14 ? 60 : 14}">Show ${days === 14 ? '60' : '14'} days</a>.</p>
${byPrompt.size ? [...byPrompt].map(([prompt, list]) => `<h2>${esc(prompt)}</h2><table><tr><th>Typed</th><th class="n">Times</th><th class="n">Players</th><th class="n">Last</th></tr>${list.map(r => `<tr><td>${esc(r.answer)}</td><td class="n">${r.tries}</td><td class="n">${r.players}</td><td class="n">${esc(r.last.slice(5))}</td></tr>`).join('')}</table>`).join('') : '<p>No unlisted answers yet.</p>'}`);
}
const html = body => ({ headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-cache' } });
export default {
  async fetch(request,env,ctx) {
    const url = new URL(request.url), origin = env.SITE_URL || url.origin;
    try {
      if (url.pathname.startsWith('/api/')) return headers(await api(request,env,url,ctx));
      if (url.pathname === '/admin' || url.pathname === '/admin/misses.json') return headers(await admin(env, url, request), { 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' });
      if (!['GET','HEAD'].includes(request.method)) return headers(fail('Method not allowed.',405));
      if (url.pathname === '/') return headers(new Response(request.method==='HEAD'?null:homePage(env),html()));
      if (['/privacy','/about'].includes(url.pathname)) return headers(new Response(request.method==='HEAD'?null:infoPage(url.pathname,env),html()));
      if (url.pathname === '/robots.txt') return headers(new Response(`User-agent: *\nAllow: /\nDisallow: /api/\nSitemap: ${origin}/sitemap.xml\n`,{headers:{'Content-Type':'text/plain; charset=utf-8'}}));
      if (url.pathname === '/sitemap.xml') return headers(new Response('<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+['/','/about','/privacy'].map(p=>`<url><loc>${origin}${p}</loc></url>`).join('')+'</urlset>',{headers:{'Content-Type':'application/xml; charset=utf-8'}}));
      const asset = env.ASSETS ? await env.ASSETS.fetch(request) : await embedded(url.pathname);
      return headers(asset, asset.ok ? { 'Cache-Control': url.pathname.endsWith('.woff2') ? 'public, max-age=31536000, immutable' : 'public, max-age=300' } : {});
    } catch (e) { console.error('Request failed:',e.message); return headers(fail('Something went wrong. Please retry.',503)); }
  },
};
