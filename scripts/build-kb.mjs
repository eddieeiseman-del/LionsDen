#!/usr/bin/env node
// Knowledge-base builder: fills the answer store ahead of time from real reference data, with
// pre-scored tiers, so players' correct answers are already there and no live check is needed.
//
//   npm run kb:build -- --all                 every question that has a recipe (kb/recipes.mjs)
//   npm run kb:build -- --id d6p1             one question
//   npm run kb:build -- --all --apply remote  write to the live game (default is a dry run)
//
// Sources: Wikidata (people, places, things; English Wikipedia article required), the CMU
// Pronouncing Dictionary (rhymes) and an English word-frequency list (words). Familiarity, which
// sets the tier, is the number of Wikipedia language editions for an entity, or how often a word
// is used. Alternate names come from Wikidata aliases, plus a person's last name when no other
// answer shares it. Results are cached in output/kb-cache, so reruns are fast.
// Run with NODE_USE_ENV_PROXY=1 behind an HTTP proxy.
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { RECIPES } from '../kb/recipes.mjs';
import { loadBank, pickQuestions, storedKeys, buildSql, applySql } from './seed-answers.mjs';
import { answerKey } from '../src/answer-store.mjs';

const UA = 'LionsDenKB/1.0 (unofficial trivia game answer lists)';
const CACHE = 'output/kb-cache';
const SOURCES = {
  cmudict: 'https://raw.githubusercontent.com/cmusphinx/cmudict/master/cmudict.dict',
  frequency: 'https://raw.githubusercontent.com/hermitdave/FrequencyWords/master/content/2018/en/en_50k.txt',
};

// ---------- Fetching with a disk cache ----------
async function cached(name, fetcher) {
  mkdirSync(CACHE, { recursive: true });
  const file = `${CACHE}/${name}`;
  if (existsSync(file)) return readFileSync(file, 'utf8');
  const text = await fetcher();
  writeFileSync(file, text);
  return text;
}
async function fetchText(url, init = {}, tries = 4) {
  for (let i = 0; ; i++) {
    try {
      const r = await fetch(url, { ...init, headers: { 'User-Agent': UA, ...(init.headers || {}) }, signal: AbortSignal.timeout(70000) });
      if (r.ok) return await r.text();
      if (i >= tries - 1 || ![429, 500, 502, 503, 504].includes(r.status)) throw new Error(`HTTP ${r.status}`);
      await new Promise(z => setTimeout(z, (Number(r.headers.get('retry-after')) || 5 * 2 ** i) * 1000));
    } catch (e) { if (i >= tries - 1) throw e; await new Promise(z => setTimeout(z, 5000 * 2 ** i)); }
  }
}

// ---------- Wikidata ----------
export function sparqlFor(where, max = 3000) {
  return `SELECT ?x ?title ?links (GROUP_CONCAT(DISTINCT ?alt; separator="|") AS ?alts) WHERE {
  hint:Query hint:optimizer "None".
  { SELECT DISTINCT ?x WHERE { ${where} } LIMIT ${max * 2} }
  ?a schema:about ?x; schema:isPartOf <https://en.wikipedia.org/>; schema:name ?title.
  ?x wikibase:sitelinks ?links.
  OPTIONAL { ?x skos:altLabel ?alt. FILTER(LANG(?alt) = "en") }
} GROUP BY ?x ?title ?links ORDER BY DESC(?links) LIMIT ${max}`;
}
async function wikidata(source) {
  const query = sparqlFor(source.where, source.max);
  const hash = createHash('sha1').update(query).digest('hex').slice(0, 16);
  const text = await cached(`wikidata-${hash}.json`, async () => { await new Promise(z => setTimeout(z, 1500)); return fetchText('https://query.wikidata.org/sparql?query=' + encodeURIComponent(query), { headers: { Accept: 'application/sparql-results+json' } }); });
  return JSON.parse(text).results.bindings.map(b => ({ title: b.title.value, popularity: Number(b.links.value), aliases: b.alts?.value ? b.alts.value.split('|') : [], origin: 'kb:wikidata' }));
}

// ---------- Words ----------
let words = null;
async function wordData() {
  if (words) return words;
  const freq = new Map();
  for (const line of (await cached('frequency.txt', () => fetchText(SOURCES.frequency))).split('\n')) { const [w, n] = line.trim().split(' '); if (w && /^[a-z]+$/.test(w)) freq.set(w, Number(n)); }
  const pron = new Map();
  for (const line of (await cached('cmudict.dict', () => fetchText(SOURCES.cmudict))).split('\n')) {
    const [head, ...phones] = line.replace(/#.*/, '').trim().split(/\s+/);
    if (!head || !phones.length) continue;
    const word = head.replace(/\(\d+\)$/, '');
    if (!pron.has(word)) pron.set(word, []);
    pron.get(word).push(phones);
  }
  return (words = { freq, pron });
}
/** The sound from the last stressed vowel to the end, stress marks removed ("state" -> "EY T"). */
export function rhymeTail(phones) {
  let i = phones.length - 1;
  while (i >= 0 && !/[12]$/.test(phones[i])) i--;
  if (i < 0) return null;
  if (phones.slice(i + 1).some(p => /\d$/.test(p))) return null; // a vowel after the stressed one
  return phones.slice(i).map(p => p.replace(/\d$/, '')).join(' ');
}
async function rhymes(source) {
  const { freq, pron } = await wordData();
  const tails = new Set((pron.get(source.word) || []).map(rhymeTail).filter(Boolean));
  const out = [];
  for (const [word, n] of freq) {
    if (word === source.word || word.length < 2 || !pron.has(word)) continue;
    if (pron.get(word).some(p => tails.has(rhymeTail(p)))) out.push({ title: word[0].toUpperCase() + word.slice(1), popularity: n, aliases: [], origin: 'kb:cmudict' });
  }
  return out;
}
async function prefixed(source) {
  const { freq } = await wordData();
  return [...freq].filter(([w]) => w.startsWith(source.prefix) && w.length > source.prefix.length + 1).map(([w, n]) => ({ title: w[0].toUpperCase() + w.slice(1), popularity: n, aliases: [], origin: 'kb:words' }));
}

// ---------- Turning results into answers ----------
const SUFFIX = /^(jr|sr|ii|iii|iv)\.?$/i;
const US_STATES = 'Alabama|Alaska|Arizona|Arkansas|California|Colorado|Connecticut|Delaware|Florida|Georgia|Hawaii|Idaho|Illinois|Indiana|Iowa|Kansas|Kentucky|Louisiana|Maine|Maryland|Massachusetts|Michigan|Minnesota|Mississippi|Missouri|Montana|Nebraska|Nevada|New Hampshire|New Jersey|New Mexico|New York|North Carolina|North Dakota|Ohio|Oklahoma|Oregon|Pennsylvania|Rhode Island|South Carolina|South Dakota|Tennessee|Texas|Utah|Vermont|Virginia|Washington|West Virginia|Wisconsin|Wyoming|D\\.C\\.';
// Real words, but not ones to show on a family-friendly answer sheet.
const CRUDE = /^(masturbat|ejaculat|castrat|copulat|urinat|impregnat|fornicat|defecat|orgasm|sex|porn|rape|whore|slut|fuck|shit|cunt|cock|dick|piss|bitch|bastard|nigg|fag)/i;
export function cleanName(title) {
  // "Bellefonte, Pennsylvania" and "Benner Township, Centre County, Pennsylvania" -> the place name.
  const name = title.replace(/\s*\([^)]*\)\s*$/, '').replace(new RegExp(`,\\s*([^,]+ County,\\s*)?(${US_STATES})$`), '').replace(/\s+/g, ' ').trim();
  if (!name || name.length > 80 || /^(list|lists|index|outline) of /i.test(name) || /disambiguation/i.test(title) || CRUDE.test(name)) return null;
  return name;
}
export function lastName(name) {
  const parts = name.replace(/,.*$/, '').split(' ').filter(p => !SUFFIX.test(p));
  return parts.length > 1 ? parts.at(-1) : null;
}
/** Percentile of familiarity within this question's new answers -> tier. Freshman stays hand-made. */
export function tierFor(rank, total) {
  const p = total > 1 ? rank / (total - 1) : 0;
  return p < 0.1 ? 'schooler' : p < 0.45 ? 'rare' : 'deepcut';
}

export function rowsFrom(question, found, { person = false, commonWords = new Set() } = {}) {
  const fresh = [];
  for (const f of found.sort((a, b) => b.popularity - a.popularity)) {
    const name = cleanName(f.title), key = name && answerKey(name);
    if (!key || question.keys.has(key) || fresh.some(x => x.key === key)) continue;
    fresh.push({ ...f, name, key });
  }
  // Last names count as aliases only when exactly one answer (old or new) has that last name.
  const surnameCount = new Map();
  if (person) for (const n of [...question.known, ...fresh.map(f => f.name)]) { const s = lastName(n); if (s) surnameCount.set(answerKey(s), (surnameCount.get(answerKey(s)) || 0) + 1); }
  const answers = [], aliases = [];
  fresh.forEach((f, i) => {
    question.keys.add(f.key);
    answers.push({ qKey: question.qKey, text: question.text, key: f.key, name: f.name, tier: tierFor(i, fresh.length), rarity: null, source: 'bulk_import', origin: f.origin, popularity: f.popularity });
    const extra = [...f.aliases.map(cleanName).filter(Boolean)];
    if (person) { const s = lastName(f.name); if (s && s.length >= 4 && surnameCount.get(answerKey(s)) === 1 && !commonWords.has(s.toLowerCase())) extra.push(s); }
    if (cleanName(f.title) !== f.title.trim()) extra.push(f.title);
    for (const alias of extra) {
      const ak = answerKey(alias);
      if (!ak || ak.length < 2 || alias.length > 60 || question.keys.has(ak)) continue;
      question.keys.add(ak);
      aliases.push({ qKey: question.qKey, aliasKey: ak, key: f.key, alias, source: 'bulk_import' });
    }
  });
  return { answers, aliases };
}

export async function gather(source) {
  if (source.type === 'wikidata') return wikidata(source);
  if (source.type === 'rhymes') return rhymes(source);
  if (source.type === 'prefix') return prefixed(source);
  throw new Error(`Unknown source type ${source.type}`);
}

export async function main(argv, { log = console.log, bank: given = null, fetchSource = gather } = {}) {
  const opts = { ids: [], all: false, apply: null };
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--all') opts.all = true;
    else if (argv[i] === '--id') opts.ids.push(argv[++i]);
    else if (argv[i] === '--apply') opts.apply = argv[++i];
    else throw new Error(`Unknown option ${argv[i]}`);
  }
  if (!opts.all && !opts.ids.length) throw new Error('Pick questions with --id or --all.');
  const bank = given || await loadBank();
  const questions = pickQuestions(bank, { ...opts, all: opts.all, questions: [] }).filter(q => RECIPES[q.text]?.length);
  storedKeys(opts.apply, questions);
  const common = fetchSource === gather ? new Set([...(await wordData()).freq.keys()].slice(0, 3000)) : new Set();
  const plan = { answers: [], aliases: [] };
  for (const q of questions) {
    for (const source of RECIPES[q.text]) {
      try {
        const skip = new Set((source.exclude || []).map(answerKey));
        const keep = source.keepIf ? new RegExp(source.keepIf) : null;
        const found = (await fetchSource(source)).filter(f => !skip.has(answerKey(cleanName(f.title) || f.title)) && (!keep || keep.test(cleanName(f.title) || '')));
        const rows = rowsFrom(q, found, { person: !!source.person, commonWords: common });
        plan.answers.push(...rows.answers); plan.aliases.push(...rows.aliases);
        log(`${q.text} · ${source.type}: ${found.length} found, ${rows.answers.length} new answers, ${rows.aliases.length} aliases`);
      } catch (e) { log(`${q.text} · ${source.type}: failed (${e.message})`); }
    }
  }
  mkdirSync('output/kb', { recursive: true });
  const base = `output/kb/kb-${new Date().toISOString().replace(/[:.]/g, '-')}`;
  writeFileSync(`${base}.json`, JSON.stringify(plan, null, 2));
  writeFileSync(`${base}.sql`, buildSql(plan));
  log(`Planned ${plan.answers.length} answers and ${plan.aliases.length} aliases → ${base}.json`);
  if (!opts.apply) { log('Dry run: nothing written. Rerun with --apply remote (live game) or --apply local.'); return plan; }
  applySql(opts.apply, `${base}.sql`);
  log(`Written to the ${opts.apply} database.`);
  return plan;
}

if (import.meta.url === pathToFileURL(process.argv[1] || '').href) main(process.argv.slice(2)).catch(e => { console.error(e.message); process.exit(1); });
