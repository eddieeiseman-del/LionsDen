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
export function distance(a, b, limit = Infinity) {
  if (Math.abs(a.length - b.length) > limit) return limit + 1;
  let row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const next = [i];
    for (let j = 1; j <= b.length; j++) next[j] = Math.min(next[j - 1] + 1, row[j] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    if (Math.min(...next) > limit) return limit + 1;
    row = next;
  }
  return row[b.length];
}
export function matchAnswer(input, answers) {
  const key = normalize(input);
  if (!key || key.length > 256) return null;
  const entries = answers.flatMap(a => [a.answer, ...(a.aliases || [])].map(word => ({ word, a, key: normalize(word) })));
  const exact = entries.find(e => e.key === key);
  if (exact) return { ...exact.a, correction: key !== normalize(exact.a.answer) };
  const allowance = key.length < 4 ? 0 : key.length < 8 ? 1 : 2;
  const candidates = entries.map(e => ({ ...e, d: distance(key, e.key, allowance) })).filter(e => e.d <= allowance).sort((a, b) => a.d - b.d);
  if (candidates.length && (!candidates[1] || candidates[0].d < candidates[1].d || candidates[0].a.answer === candidates[1].a.answer)) return { ...candidates[0].a, correction: true };
  return null;
}
export function shareText(day, results, { name = "Lion's Den", url = '' } = {}) {
  const score = results.reduce((s, r) => s + r.score, 0);
  return `${name} #${day} 🦁\n${score}/700 · ${(score * 10).toLocaleString('en-US')} steps\n${results.map(r => TIERS[r.tier]?.emoji || '⬛').join('')}${url ? '\n' + url : ''}`;
}
