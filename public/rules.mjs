// Tier ids are kept from the original engine (plankton … krillion); only names, art and colours change.
export const TIERS = {
  plankton: { name: 'Freshman', score: 10, emoji: '🎒', color: '#9fb2cf', blurb: 'The answer everyone blurts out.' },
  tooclever: { name: 'Overthinker', score: 15, emoji: '🤓', color: '#ff9f43', blurb: 'The “obscure” answer half the class thought of.' },
  schooler: { name: 'Upperclass', score: 30, emoji: '📚', color: '#4f8dff', blurb: 'Solid. You know your way around.' },
  rare: { name: "Dean's List", score: 60, emoji: '🎓', color: '#7fe0ff', blurb: 'An uncommon answer. Nice pull.' },
  deepcut: { name: 'Alumni', score: 85, emoji: '🏛️', color: '#a98bff', blurb: 'True deep knowledge. Few get this far.' },
  krillion: { name: 'Legend', score: 100, emoji: '🦁', color: '#ffd166', blurb: 'The designated gem. Straight up the mountain.' },
};
export const BANDS = [
  { min: 0, max: 150, tier: 'plankton', name: 'Freshman', text: 'Barely left the dorms.' },
  { min: 151, max: 250, tier: 'schooler', name: 'Upperclass', text: 'Made it past the HUB.' },
  { min: 251, max: 350, tier: 'rare', name: "Dean's List", text: 'Old Main is in sight. Nice.' },
  { min: 351, max: 449, tier: 'deepcut', name: 'Alumni', text: 'You earned a Creamery stop.' },
  { min: 450, max: 700, tier: 'krillion', name: 'Legend', text: 'Stadium and beyond. Absurd.' },
];
// The campus route (in steps; score × 10). Shared by the scene and the leaderboard.
export const STOPS = [
  { at: 0, name: 'The Dorms', kind: 'dorms' },
  { at: 1000, name: 'HUB-Robeson Center', kind: 'hub' },
  { at: 2000, name: 'Pattee Library', kind: 'library' },
  { at: 3000, name: 'Old Main', kind: 'oldmain' },
  { at: 3550, name: 'Lion Shrine', kind: 'shrine' },
  { at: 4000, name: 'Berkey Creamery', kind: 'creamery' },
  { at: 5000, name: 'Beaver Stadium', kind: 'stadium' },
  { at: 6000, name: 'Mount Nittany Trailhead', kind: 'trailhead' },
  { at: 7000, name: 'Mount Nittany Summit', kind: 'summit' },
];
export const stopFor = steps => [...STOPS].reverse().find(s => steps >= s.at) || STOPS[0];
export const ROUND_MS = 25000;
export const PREVIEW_MS = 3000;
// When an answer check takes longer than this, the round clock stops until the check finishes.
export const CHECK_PAUSE_MS = 2000;
// The most time one check can hand back (the client gives up on a request after 15 s).
export const MAX_CHECK_CREDIT_MS = 15000;
export const ROUNDS = 7;
export const bandFor = score => [...BANDS].reverse().find(b => score >= b.min) || BANDS[0];
export const normalize = value => String(value).normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/&/g, 'and').replace(/[^a-z0-9]/g, '');
export function etDate(now = Date.now()) {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/New_York', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(now));
}
export function resetAt(date) {
  const next = new Date(date + 'T12:00:00Z'); next.setUTCDate(next.getUTCDate() + 1);
  const day = next.toISOString().slice(0, 10);
  const probe = new Date(day + 'T04:00:00Z');
  return etDate(probe) === day ? probe.getTime() : Date.parse(day + 'T05:00:00Z');
}
// Edit distance that also counts a swapped pair of letters ("pattee" / "patete") as one typo.
export function distance(a, b, limit = Infinity) {
  if (Math.abs(a.length - b.length) > limit) return limit + 1;
  let prev = null, row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const next = [i];
    for (let j = 1; j <= b.length; j++) {
      next[j] = Math.min(next[j - 1] + 1, row[j] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (prev && i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) next[j] = Math.min(next[j], prev[j - 2] + 1);
    }
    if (Math.min(...next) > limit) return limit + 1;
    prev = row; row = next;
  }
  return row[b.length];
}
// Looser key: drops a leading "the/a/an", apostrophes and a plural "s", and expands a few
// abbreviations, so "the creamery", "Mt. Nittany" and "hot dog" match "Creamery",
// "Mount Nittany" and "Hot Dogs" without a confirm step.
const ABBREVIATIONS = { mt: 'mount', mtn: 'mountain', ave: 'avenue', rd: 'road', blvd: 'boulevard', univ: 'university', pa: 'pennsylvania', psu: 'pennstate', n: 'and' };
const words = value => String(value).normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/&/g, ' and ').replace(/['’‘`]/g, '').split(/[^a-z0-9]+/).filter(Boolean);
export const looseKey = value => {
  const list = words(value); if (list.length > 1 && ['the', 'a', 'an'].includes(list[0])) list.shift();
  const key = list.map(w => ABBREVIATIONS[w] || w).join('');
  return key.length > 4 ? key.replace(/ies$/, 'y').replace(/(?<!s)s$/, '') : key;
};
// Words too common to identify an answer on their own.
const COMMON = new Set(['state', 'penn', 'pennsylvania', 'university', 'college', 'school', 'building', 'center', 'centre', 'street', 'avenue', 'road', 'mount', 'mountain', 'creek', 'valley', 'field', 'stadium', 'park', 'hall', 'lion', 'lions', 'nittany', 'engineering', 'science', 'sciences', 'studies', 'management', 'national', 'american', 'little', 'great', 'north', 'south', 'east', 'west', 'white', 'black', 'chocolate', 'house', 'bowl', 'river', 'lake', 'campus']);
export const allowanceFor = n => n < 4 ? 0 : n < 6 ? 1 : n < 10 ? 2 : 3;
export function matchAnswer(input, answers) {
  const key = normalize(input);
  if (!key || key.length > 256) return null;
  const entries = answers.flatMap(a => [a.answer, ...(a.aliases || [])].map(word => ({ word, a, key: normalize(word), loose: looseKey(word) })));
  // 1. Exact answer or alias (nicknames count as exact).
  const exact = entries.find(e => e.key === key);
  if (exact) return { ...exact.a, correction: false };
  // 2. Same answer once "the", plurals and abbreviations are ignored.
  const loose = looseKey(input), sameLoose = entries.filter(e => e.loose === loose);
  if (loose.length >= 2 && sameLoose.length && sameLoose.every(e => e.a === sameLoose[0].a)) return { ...sameLoose[0].a, correction: false };
  // 3. Typos: closest answer within a length-based allowance; ask to confirm.
  const allowance = allowanceFor(loose.length);
  const candidates = entries.map(e => ({ ...e, d: Math.min(distance(key, e.key, allowance), distance(loose, e.loose, allowance)) })).filter(e => e.d <= allowance).sort((a, b) => a.d - b.d);
  if (candidates.length && (!candidates[1] || candidates[0].d < candidates[1].d || candidates[0].a === candidates[1].a)) return { ...candidates[0].a, correction: true };
  // 4. One distinctive word of a longer answer ("Lilledahl", "Altoona", "Kinnick"); ask to confirm.
  if (loose.length >= 5 && !COMMON.has(loose)) {
    const hits = new Set();
    for (const e of entries) for (const w of words(e.word)) if (w.length >= 5 && !COMMON.has(w) && distance(loose, looseKey(w), w.length >= 7 ? 1 : 0) <= (w.length >= 7 ? 1 : 0)) hits.add(e.a);
    if (hits.size === 1) return { ...[...hits][0], correction: true };
  }
  // 5. The start of a longer answer ("pattee lib"), or an answer with extra words around it
  // ("beaver stadium seats", "hot dogs from sheetz"); ask to confirm.
  if (loose.length >= 5) {
    const starts = new Set(entries.filter(e => e.loose.length > loose.length && e.loose.startsWith(loose)).map(e => e.a));
    if (starts.size === 1) return { ...[...starts][0], correction: true };
  }
  const inside = entries.filter(e => e.loose.length >= 4 && loose.length > e.loose.length && loose.includes(e.loose)).sort((x, y) => y.loose.length - x.loose.length);
  if (inside.length && inside.filter(e => e.loose.length === inside[0].loose.length).every(e => e.a === inside[0].a)) return { ...inside[0].a, correction: true };
  // 6. "Penn State Altoona", "University of Iowa", "the Steelers": try again without the prefix.
  const trimmed = String(input).trim().replace(/^(penn\s*state|psu|the|university\s+of|univ\.?\s+of)\s+/i, '');
  if (trimmed !== String(input).trim() && trimmed) return matchAnswer(trimmed, answers);
  return null;
}
export function shareText(day, results, { name = "Nittillion", url = '' } = {}) {
  const score = results.reduce((s, r) => s + r.score, 0);
  return `${name} #${day} 🦁\n${score}/700 · ${(score * 10).toLocaleString('en-US')} steps\n${results.map(r => TIERS[r.tier]?.emoji || '⬛').join('')}${url ? '\n' + url : ''}`;
}
