// Knowledge-base builder (offline, with stand-in sources).
import test from 'node:test';
import assert from 'node:assert/strict';
import { rhymeTail, cleanName, lastName, tierFor, rowsFrom, main, sparqlFor } from '../scripts/build-kb.mjs';
import { BANK } from '../src/puzzles.mjs';
import { RECIPES } from '../kb/recipes.mjs';

test('rhymes use the sound from the last stressed vowel', () => {
  assert.equal(rhymeTail(['S', 'T', 'EY1', 'T']), 'EY T');
  assert.equal(rhymeTail(['S', 'EH1', 'L', 'AH0', 'B', 'R', 'EY2', 'T']), 'EY T');
  assert.equal(rhymeTail(['S', 'T', 'EY1', 'T', 'L', 'IY0']), null, 'a vowel after the stressed one is not a rhyme ending');
});

test('names are cleaned, lists and crude words dropped, last names found', () => {
  assert.equal(cleanName('John Urschel (American football)'), 'John Urschel');
  assert.equal(cleanName('List of Penn State people'), null);
  assert.equal(cleanName('Bellefonte, Pennsylvania'), 'Bellefonte');
  assert.equal(cleanName('Benner Township, Centre County, Pennsylvania'), 'Benner Township');
  assert.equal(cleanName('Washington, D.C.'), 'Washington');
  assert.equal(cleanName('Masturbate'), null);
  assert.equal(lastName('Ki-Jana Carter'), 'Carter');
  assert.equal(lastName('Joey Porter Jr.'), 'Porter');
  assert.equal(lastName('Simba'), null);
  assert.deepEqual([0, 1, 5, 9].map(i => tierFor(i, 10)), ['schooler', 'rare', 'deepcut', 'deepcut']);
});

test('rows skip known answers, rank by familiarity and add unique last names as aliases', () => {
  const question = { qKey: 'q', text: 'Q', known: ['Saquon Barkley', 'Lenny Moore'], keys: new Set(['saquonbarkley', 'lennymoore', 'barkley']) };
  const found = [
    { title: 'Saquon Barkley', popularity: 50, aliases: [], origin: 'kb:wikidata' },
    { title: 'Zebedee Quorn (American football)', popularity: 5, aliases: ['Zeb Quorn'], origin: 'kb:wikidata' },
    { title: 'Ada Moore', popularity: 9, aliases: [], origin: 'kb:wikidata' },
  ];
  const { answers, aliases } = rowsFrom(question, found, { person: true });
  assert.deepEqual(answers.map(a => [a.name, a.tier, a.popularity]), [['Ada Moore', 'schooler', 9], ['Zebedee Quorn', 'deepcut', 5]]);
  assert.deepEqual(aliases.map(a => a.alias).sort(), ['Quorn', 'Zeb Quorn', 'Zebedee Quorn (American football)'].sort(), 'Moore is shared with Lenny Moore, so not an alias');
});

test('recipes point at real questions and build valid-looking queries', async () => {
  const texts = new Set(BANK.flat().map(p => p.text));
  for (const text of Object.keys(RECIPES)) assert.ok(texts.has(text), `recipe for unknown question: ${text}`);
  assert.match(sparqlFor('?x wdt:P69 wd:Q739627.', 10), /LIMIT 10$/);
  const plan = await main(['--id', 'd1p6'], { log: () => {}, bank: BANK, fetchSource: async () => [{ title: 'Skate', popularity: 9, aliases: [] }, { title: 'Zorbulate', popularity: 3, aliases: [], origin: 'kb:cmudict' }] });
  assert.deepEqual(plan.answers.map(a => a.name), ['Zorbulate'], 'Skate is already on the list');
});
