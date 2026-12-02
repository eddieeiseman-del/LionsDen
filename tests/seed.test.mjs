// The bulk seeder, with a stand-in Claude client: dedupe, review routing and SQL output.
import test from 'node:test';
import assert from 'node:assert/strict';
import { main, buildSql, seededRows } from '../scripts/seed-answers.mjs';
import { BANK } from '../src/puzzles.mjs';

test('seeder: asks each angle, drops known answers and aliases, routes low confidence to review', async () => {
  const asked = [];
  const replies = {
    common: [{ canonical_name: 'Simba', aliases: [], rarity_score: 5, confidence: 'high' }, { canonical_name: 'Kimba Two', aliases: ['Kimba 2', 'Simba', 'kimba two'], rarity_score: 25, confidence: 'high' }],
    deep: [{ canonical_name: 'kimba two', aliases: [], rarity_score: 80, confidence: 'high' }, { canonical_name: "O'Malley the Lion", aliases: ['OMalley'], rarity_score: 90, confidence: 'low' }],
  };
  const client = { beta: { messages: { stream: params => { asked.push(params); const angle = /obscure/.test(params.messages[0].content) ? 'deep' : 'common'; return { finalMessage: async () => ({ stop_reason: 'end_turn', parsed_output: { answers: replies[angle] }, usage: { input_tokens: 1000, output_tokens: 500 } }) }; } } } };
  const plan = await main(['--id', 'd1p1', '--angles', 'common,deep', '--counts', '50,100'], { client, log: () => {}, bank: BANK });
  assert.equal(asked.length, 2);
  assert.equal(asked[0].model, 'claude-opus-5-5');
  assert.match(asked[0].messages[0].content, /Simba/);
  assert.match(asked[1].messages[0].content, /Kimba Two/, 'later passes see earlier finds');
  assert.deepEqual(plan.answers.map(a => [a.name, a.source, a.tier]), [['Kimba Two', 'bulk_import', 'schooler'], ["O'Malley the Lion", 'pending_review', 'deepcut']]);
  assert.deepEqual(plan.aliases.map(a => a.alias), ['Kimba 2', 'OMalley']);
  const sql = buildSql(plan, 1);
  assert.match(sql, /'O''Malley the Lion'/);
  assert.match(sql, /ON CONFLICT\(question_key,canonical_key\) DO NOTHING/);
});

test('seeder: --all covers every question once; --sync-seeded mirrors the hand-made bank', async () => {
  let calls = 0;
  const client = { beta: { messages: { stream: () => ({ finalMessage: async () => { calls++; return { stop_reason: 'end_turn', parsed_output: { answers: [] }, usage: {} }; } }) } } };
  await main(['--all', '--angles', 'common'], { client, log: () => {}, bank: BANK });
  const { questionKey } = await import('../src/answer-store.mjs');
  assert.equal(calls, new Set(BANK.flat().map(p => questionKey(p.text))).size, 'one call per distinct question (linked wordings count once)');
  const seeded = seededRows(BANK);
  assert.ok(seeded.answers.length > 4000);
  assert.ok(seeded.answers.every(a => a.source === 'seeded'));
});
