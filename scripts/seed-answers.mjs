#!/usr/bin/env node
// Bulk answer seeder: asks Claude for many more answers per question, from several angles, and
// writes them (deduplicated) into the answer store in D1 before players ever see the question.
//
//   npm run seed:answers -- --id d3p1                 one question by id (day 3, question 1)
//   npm run seed:answers -- --question "Name a …"     any prompt text, even one not in the bank yet
//   npm run seed:answers -- --all                     backfill every question in the bank
//
// Options:
//   --apply remote|local   write to the live database (wrangler.production.jsonc) or the local one.
//                          Without it, nothing is written: the plan is saved to output/seeds/ to read first.
//   --angles common,mid,deep   which passes to run (default: all three)
//   --counts 50,100,100        answers to ask for in each pass
//   --concurrency 3            questions worked on at once
//   --sync-seeded              also mirror the hand-made bank into the store (no model calls)
//
// Needs ANTHROPIC_API_KEY (or an `ant auth login` profile). Answers the model marks low-confidence
// are stored as pending_review and don't score until approved on /admin.
import Anthropic from '@anthropic-ai/sdk';
import { z } from 'zod';
import { betaZodOutputFormat } from '@anthropic-ai/sdk/helpers/beta/zod';
import { execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync, readFileSync, existsSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { BANK as BUILT_IN } from '../src/puzzles.mjs';
import { bankFromCsv } from '../src/bank.mjs';
import { questionKey, answerKey, tierForRarity } from '../src/answer-store.mjs';

export const MODEL = 'claude-opus-5-5';
export const ANGLES = {
  common: { label: 'the most common answers', ask: n => `the ${n} answers most players would type first: the obvious, popular ones (rarity_score roughly 1-35)` },
  mid: { label: 'mid-tier answers', ask: n => `${n} solid but less obvious answers that a Penn State student or fan who knows the topic would give (rarity_score roughly 30-70)` },
  deep: { label: 'deep cuts', ask: n => `${n} obscure, deep-cut answers that only devoted fans or experts would know (rarity_score roughly 60-100). Every one must still be correct` },
};

const Batch = z.object({
  answers: z.array(z.object({
    canonical_name: z.string(),
    aliases: z.array(z.string()),
    rarity_score: z.number().int(),
    confidence: z.enum(['high', 'medium', 'low']),
  })),
});

const SYSTEM = `You build answer lists for Nittillion, an unofficial daily Penn State trivia game modeled on Krillion. Each round shows a prompt; a player has 25 seconds to type one answer, and any correct answer on the list scores. Players get frustrated when a correct answer isn't accepted, so lists should be broad.

For each answer give:
- canonical_name: the standard, properly spelled and capitalized name.
- aliases: other ways players will type it: nicknames, abbreviations, alternate spellings, singular/plural forms and common typos. Empty if none.
- rarity_score: 1 to 100; 1 means almost every player thinks of it, 100 means only an expert would.
- confidence: high if you're sure it's correct, medium if fairly sure, low if unsure. Leave out anything you believe is wrong.

Only real, correct answers to the prompt. No duplicates of answers already on the list, under any spelling.`;

// ---------- Inputs ----------
export function parseArgs(argv) {
  const o = { ids: [], questions: [], all: false, apply: null, angles: Object.keys(ANGLES), counts: [50, 100, 100], concurrency: 3, syncSeeded: false };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i], v = () => argv[++i];
    if (a === '--id') o.ids.push(v());
    else if (a === '--question') o.questions.push(v());
    else if (a === '--all') o.all = true;
    else if (a === '--apply') o.apply = v();
    else if (a === '--angles') o.angles = v().split(',').map(s => s.trim()).filter(s => ANGLES[s]);
    else if (a === '--counts') o.counts = v().split(',').map(Number);
    else if (a === '--concurrency') o.concurrency = Math.max(1, Number(v()) || 3);
    else if (a === '--sync-seeded') o.syncSeeded = true;
    else throw new Error(`Unknown option ${a}`);
  }
  if (o.apply && !['remote', 'local'].includes(o.apply)) throw new Error('--apply must be remote or local');
  return o;
}

/** The live bank: the answer Sheet if one is configured, else src/puzzles.mjs. */
export async function loadBank() {
  const config = existsSync('wrangler.production.jsonc') ? readFileSync('wrangler.production.jsonc', 'utf8') : '';
  const id = process.env.ANSWER_SHEET_ID || /"ANSWER_SHEET_ID"\s*:\s*"([^"]+)"/.exec(config)?.[1];
  if (!id) return BUILT_IN;
  try {
    const r = await fetch(`https://docs.google.com/spreadsheets/d/${id}/export?format=csv`, { signal: AbortSignal.timeout(15000) });
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    const { bank, source } = bankFromCsv(await r.text(), BUILT_IN);
    console.log(`Answer bank: ${source === 'sheet' ? 'Google Sheet' : 'built-in'}`);
    return bank;
  } catch (e) { console.log(`Couldn't read the answer Sheet (${e.message}); using the built-in bank.`); return BUILT_IN; }
}

/** Questions to seed, each with every answer/alias key the game already knows. */
export function pickQuestions(bank, opts) {
  const all = bank.flat(), out = new Map();
  const add = (text, answers = []) => {
    const qKey = questionKey(text), q = out.get(qKey) || { qKey, text, known: [], keys: new Set() };
    for (const a of answers) { q.known.push(a.answer); for (const x of [a.answer, ...(a.aliases || [])]) q.keys.add(answerKey(x)); }
    out.set(qKey, q);
  };
  const byText = text => all.filter(p => questionKey(p.text) === questionKey(text));
  if (opts.all) all.forEach(p => add(p.text, p.answers));
  for (const id of opts.ids) { const p = all.find(x => x.id === id); if (!p) throw new Error(`No question ${id}`); byText(p.text).forEach(x => add(x.text, x.answers)); }
  for (const text of opts.questions) { const found = byText(text); found.length ? found.forEach(x => add(x.text, x.answers)) : add(text); }
  return [...out.values()];
}

// ---------- Talking to Claude ----------
export async function askAngle(client, question, angle, count) {
  const known = question.known.slice(0, 500).map(a => `- ${a}`).join('\n') || '(none yet)';
  const stream = client.beta.messages.stream({
    model: MODEL,
    max_tokens: 64000,
    betas: ['server-side-fallback-2026-07-01'],
    fallbacks: 'default',
    output_config: { effort: 'high', format: betaZodOutputFormat(Batch) },
    system: SYSTEM,
    messages: [{ role: 'user', content: `Prompt: ${JSON.stringify(question.text)}\n\nAlready on the list:\n${known}\n\nGive ${ANGLES[angle].ask(count)}, with aliases for each.` }],
  });
  const message = await stream.finalMessage();
  if (message.stop_reason === 'refusal' || !message.parsed_output) throw new Error(`no usable answers (stop reason ${message.stop_reason})`);
  return { answers: message.parsed_output.answers, usage: message.usage };
}

/** Turn model answers into store rows, dropping anything already known (by answer or alias). */
export function rowsFor(question, generated) {
  const answers = [], aliases = [];
  for (const g of generated) {
    const name = String(g.canonical_name || '').replace(/\s+/g, ' ').trim().slice(0, 80), key = answerKey(name);
    if (!name || !key || question.keys.has(key)) continue;
    question.keys.add(key);
    answers.push({ qKey: question.qKey, text: question.text, key, name, tier: tierForRarity(g.rarity_score), rarity: Math.max(1, Math.min(100, Math.round(g.rarity_score) || 50)), source: g.confidence === 'low' ? 'pending_review' : 'bulk_import' });
    for (const alias of g.aliases || []) {
      const a = String(alias).trim().slice(0, 80), ak = answerKey(a);
      if (!a || !ak || question.keys.has(ak)) continue;
      question.keys.add(ak);
      aliases.push({ qKey: question.qKey, aliasKey: ak, key, alias: a });
    }
  }
  return { answers, aliases };
}

// ---------- Writing ----------
const sql = v => v === null || v === undefined ? 'NULL' : typeof v === 'number' ? String(v) : `'${String(v).replace(/'/g, "''")}'`;
export function buildSql({ answers, aliases }, now = Date.now()) {
  const lines = [];
  for (const a of answers) lines.push(`INSERT INTO bank_answers(question_key,canonical_key,canonical_name,question_text,tier,rarity_score,source,origin,popularity,hit_count,created_at,updated_at) VALUES(${[a.qKey, a.key, a.name, a.text, a.tier, a.rarity ?? null, a.source, a.origin ?? null, a.popularity ?? null].map(sql).join(',')},0,${now},${now}) ON CONFLICT(question_key,canonical_key) DO NOTHING;`);
  const originOf = new Map(answers.map(a => [a.qKey + '|' + a.key, a.origin ?? null]));
  for (const a of aliases) lines.push(`INSERT OR IGNORE INTO bank_aliases(question_key,alias_key,canonical_key,alias,source,origin,created_at) VALUES(${[a.qKey, a.aliasKey, a.key, a.alias, a.source || 'bulk_import', originOf.get(a.qKey + '|' + a.key) ?? null].map(sql).join(',')},${now});`);
  // Keep the answer sheet's "+ N more" counts current.
  if (answers.some(a => a.origin)) lines.push("INSERT OR REPLACE INTO kb_counts(question_key,total) SELECT question_key,COUNT(*) FROM bank_answers WHERE origin LIKE 'kb:%' AND source='bulk_import' GROUP BY question_key;");
  return lines.join('\n') + '\n';
}
/** The hand-made bank as 'seeded' rows, so hit counts cover every answer from the start. */
export function seededRows(bank) {
  const answers = [], seen = new Set();
  for (const p of bank.flat()) for (const a of p.answers) {
    const qKey = questionKey(p.text), key = answerKey(a.answer);
    if (!key || seen.has(qKey + '|' + key)) continue;
    seen.add(qKey + '|' + key);
    answers.push({ qKey, text: p.text, key, name: a.answer, tier: a.tier, rarity: null, source: 'seeded' });
  }
  return { answers, aliases: [] };
}

function wrangler(args) {
  return execFileSync('npx', ['wrangler', 'd1', 'execute', 'lions-den', ...args], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'], env: { ...process.env, CI: '1' }, maxBuffer: 512 * 1024 * 1024 });
}
function dbArgs(apply) { return apply === 'remote' ? ['--remote', '--config', 'wrangler.production.jsonc'] : ['--local']; }
/** Keys already in the store, so reruns don't ask the model to repeat itself. */
export function storedKeys(apply, questions) {
  if (!apply) return;
  const out = JSON.parse(wrangler([...dbArgs(apply), '--json', '--command', 'SELECT question_key AS q, canonical_key AS k, canonical_name AS n FROM bank_answers UNION ALL SELECT question_key, alias_key, NULL FROM bank_aliases']));
  const rows = out.flatMap(r => r.results || []), byQ = new Map(questions.map(q => [q.qKey, q]));
  for (const r of rows) { const q = byQ.get(r.q); if (!q) continue; q.keys.add(r.k); if (r.n) q.known.push(r.n); }
}

export function applySql(apply, file) { wrangler([...dbArgs(apply), '--file', file]); }
async function pool(items, size, work) {
  let next = 0;
  await Promise.all(Array.from({ length: Math.min(size, items.length) }, async () => { while (next < items.length) { const i = next++; await work(items[i], i); } }));
}

export async function main(argv, { client = null, log = console.log, bank: given = null } = {}) {
  const opts = parseArgs(argv);
  if (!opts.all && !opts.ids.length && !opts.questions.length && !opts.syncSeeded) throw new Error('Pick questions with --id, --question or --all (see the top of scripts/seed-answers.mjs).');
  const bank = given || await loadBank(), questions = pickQuestions(bank, opts);
  storedKeys(opts.apply, questions);
  const plan = { answers: [], aliases: [] };
  if (opts.syncSeeded) { const s = seededRows(bank); plan.answers.push(...s.answers); log(`Mirroring ${s.answers.length} hand-made answers.`); }
  if (questions.length) {
    client ||= new Anthropic();
    let input = 0, output = 0, failures = 0;
    log(`Seeding ${questions.length} question(s), passes: ${opts.angles.join(', ')}.`);
    await pool(questions, opts.concurrency, async (q, i) => {
      for (const [n, angle] of opts.angles.entries()) {
        try {
          const { answers, usage } = await askAngle(client, q, angle, opts.counts[n] ?? opts.counts.at(-1));
          input += usage?.input_tokens || 0; output += usage?.output_tokens || 0;
          const rows = rowsFor(q, answers);
          plan.answers.push(...rows.answers); plan.aliases.push(...rows.aliases);
          for (const a of rows.answers) q.known.push(a.name);
          log(`[${i + 1}/${questions.length}] ${q.text} · ${ANGLES[angle].label}: ${rows.answers.length} new answers, ${rows.aliases.length} aliases`);
        } catch (e) { failures++; log(`[${i + 1}/${questions.length}] ${q.text} · ${ANGLES[angle].label}: failed (${e.message})`); }
      }
    });
    log(`Model usage: ${input.toLocaleString('en-US')} input / ${output.toLocaleString('en-US')} output tokens (about $${(input * 4e-6 + output * 20e-6).toFixed(2)}).${failures ? ` ${failures} pass(es) failed.` : ''}`);
  }
  mkdirSync('output/seeds', { recursive: true });
  const stamp = new Date().toISOString().replace(/[:.]/g, '-'), base = `output/seeds/seed-${stamp}`;
  writeFileSync(`${base}.json`, JSON.stringify(plan, null, 2));
  writeFileSync(`${base}.sql`, buildSql(plan));
  const pending = plan.answers.filter(a => a.source === 'pending_review').length;
  log(`Planned ${plan.answers.length} answers (${pending} for review) and ${plan.aliases.length} aliases → ${base}.json`);
  if (!opts.apply) { log('Dry run: nothing written. Rerun with --apply remote (live game) or --apply local.'); return plan; }
  if (plan.answers.length || plan.aliases.length) { applySql(opts.apply, `${base}.sql`); log(`Written to the ${opts.apply} database.`); }
  return plan;
}

if (import.meta.url === pathToFileURL(process.argv[1] || '').href) main(process.argv.slice(2)).catch(e => { console.error(e.message); process.exit(1); });
