// The live answer bank. When ANSWER_SHEET_ID is set, questions and answers come from that
// Google Sheet (first tab, exported as CSV), checked at most every few minutes. Any day the
// sheet leaves incomplete, and any failure to reach it, falls back to src/puzzles.mjs.
import { BANK as BUILT_IN } from './puzzles.mjs';
import { TIERS } from '../public/rules.mjs';

const TTL = 3 * 60 * 1000;
let current = { bank: BUILT_IN, version: 0, source: 'built-in', checkedAt: 0, problems: [], days: BUILT_IN.length };
let loading = null;

export const bankStatus = () => ({ source: current.source, days: current.bank.length, answers: current.bank.flat().reduce((n, p) => n + p.answers.length, 0), checkedAt: current.checkedAt || null, problems: current.problems.slice(0, 20) });
export const bankVersion = () => current.version;
export const currentBank = () => current.bank;

// After the sheet has loaded once, refreshes run in the background so no request waits on Google.
export async function loadBank(env, ctx) {
  const id = env?.ANSWER_SHEET_ID;
  if (!id || Date.now() - current.checkedAt < TTL) return current.bank;
  loading ||= (async () => {
    try {
      const response = await fetch(`https://docs.google.com/spreadsheets/d/${encodeURIComponent(id)}/export?format=csv`, { signal: AbortSignal.timeout(5000), redirect: 'follow' });
      if (!response.ok) throw new Error(`sheet returned ${response.status}`);
      const parsed = bankFromCsv(await response.text(), BUILT_IN);
      const changed = JSON.stringify(parsed.bank) !== JSON.stringify(current.bank);
      current = { bank: parsed.bank, version: current.version + (changed ? 1 : 0), source: parsed.source, checkedAt: Date.now(), problems: parsed.problems };
    } catch (e) {
      console.error('Answer sheet unavailable:', e.message);
      current = { ...current, checkedAt: Date.now(), problems: [`Could not read the sheet: ${e.message}. Using the last good copy.`] };
    } finally { loading = null; }
  })();
  if (current.checkedAt && ctx?.waitUntil) ctx.waitUntil(loading); else await loading;
  return current.bank;
}

// RFC 4180 CSV: quoted fields may hold commas, quotes ("") and line breaks.
export function parseCsv(text) {
  const rows = []; let row = [], field = '', quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) { if (c === '"' && text[i + 1] === '"') { field += '"'; i++; } else if (c === '"') quoted = false; else field += c; continue; }
    if (c === '"') quoted = true;
    else if (c === ',') { row.push(field); field = ''; }
    else if (c === '\n' || c === '\r') { if (c === '\r' && text[i + 1] === '\n') i++; row.push(field); rows.push(row); row = []; field = ''; }
    else field += c;
  }
  if (field || row.length) { row.push(field); rows.push(row); }
  return rows;
}

const TIER_NAMES = Object.fromEntries(Object.entries(TIERS).flatMap(([id, t]) => [[id, id], [t.name.toLowerCase().replace(/[^a-z]/g, ''), id], [String(t.score), id]]));
const tierFor = value => TIER_NAMES[String(value).toLowerCase().replace(/[^a-z0-9]/g, '')];
const column = (header, ...names) => header.findIndex(h => names.includes(h.trim().toLowerCase().replace(/[^a-z#]/g, '')));

// Columns (any order, matched by header): Day, #, Question, Tier, Answer, Also accept, Fun fact.
export function bankFromCsv(text, fallback = BUILT_IN) {
  const rows = parseCsv(text.replace(/^﻿/, '')), problems = [];
  const header = rows.shift() || [];
  const col = { day: column(header, 'day'), q: column(header, '#', 'q', 'question#', 'questionnumber', 'number'), text: column(header, 'question', 'prompt'), tier: column(header, 'tier'), answer: column(header, 'answer'), aliases: column(header, 'alsoaccept', 'aliases', 'alternatespellings'), quip: column(header, 'funfact', 'quip', 'note') };
  if ([col.day, col.q, col.tier, col.answer].some(i => i < 0)) return { bank: fallback, source: 'built-in', problems: ['The first tab needs Day, #, Tier and Answer columns.'] };
  const days = new Map();
  rows.forEach((r, i) => {
    const cell = k => (col[k] >= 0 ? r[col[k]] || '' : '').trim();
    if (!r.some(v => v.trim())) return;
    const day = parseInt(cell('day'), 10), q = parseInt(cell('q'), 10), answer = cell('answer'), tier = tierFor(cell('tier'));
    const line = `Row ${i + 2}`;
    if (!(day >= 1 && day <= 999) || !(q >= 1 && q <= 7)) return problems.push(`${line}: Day must be a number and # must be 1 to 7.`);
    if (!answer) return cell('text') ? null : problems.push(`${line}: no answer.`);
    if (!tier) return problems.push(`${line}: unknown tier "${cell('tier')}". Use Freshman, Overthinker, Upperclass, Dean's List, Alumni or Legend.`);
    if (!days.has(day)) days.set(day, new Map());
    const prompts = days.get(day);
    if (!prompts.has(q)) prompts.set(q, { text: '', answers: [] });
    const prompt = prompts.get(q);
    if (!prompt.text && cell('text')) prompt.text = cell('text');
    prompt.answers.push({ answer, aliases: cell('aliases').split(/[;|]/).map(s => s.trim()).filter(Boolean), ...(cell('quip') ? { quip: cell('quip') } : {}), tier });
  });
  const bank = [], last = Math.max(0, ...days.keys(), fallback.length);
  let fromSheet = 0;
  for (let d = 1; d <= last; d++) {
    const prompts = days.get(d), complete = prompts && [1, 2, 3, 4, 5, 6, 7].every(q => prompts.get(q)?.text && prompts.get(q).answers.length);
    if (complete) { bank.push([1, 2, 3, 4, 5, 6, 7].map(q => ({ id: `d${d}p${q}`, text: prompts.get(q).text, answers: prompts.get(q).answers }))); fromSheet++; continue; }
    if (prompts) problems.push(`Day ${d} needs all 7 questions, each with a question and at least one answer${fallback[d - 1] ? '; using the built-in day for now' : ''}.`);
    if (fallback[d - 1]) bank.push(fallback[d - 1]); else break;
  }
  for (const [d, prompts] of days) for (const [q, p] of prompts) {
    const legends = p.answers.filter(a => a.tier === 'krillion').length;
    if (legends !== 1 && d <= bank.length) problems.push(`Day ${d} #${q} has ${legends} Legend answers (one is the usual rule).`);
  }
  return { bank: bank.length ? bank : fallback, source: fromSheet ? 'sheet' : 'built-in', problems };
}
