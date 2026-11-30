// Runs tools/answer-finder.gs (Google Apps Script) against a stand-in Sheet and a stand-in Claude API.
import test from 'node:test'; import vm from 'node:vm'; import fs from 'node:fs'; import assert from 'node:assert/strict';
import { BANK } from '../src/puzzles.mjs'; import { TIERS } from '../public/rules.mjs';
const code = fs.readFileSync(new URL('../tools/answer-finder.gs', import.meta.url), 'utf8');
const bank = BANK[0].flatMap((p, i) => p.answers.map(a => [1, i + 1, p.text, TIERS[a.tier].name, a.answer, a.aliases.join('; '), a.quip || '']));
test('answer finder: builds requests, filters duplicates, adds approved answers', () => {
class Range { constructor(sh, r, c, nr, nc) { Object.assign(this, { sh, r, c, nr, nc }); }
  getValues() { const o = []; for (let i = 0; i < this.nr; i++) { const row = this.sh.data[this.r - 1 + i] || []; o.push(Array.from({ length: this.nc }, (_, j) => row[this.c - 1 + j] ?? '')); } return o; }
  setValues(v) { v.forEach((row, i) => { const t = (this.sh.data[this.r - 1 + i] ||= []); row.forEach((x, j) => t[this.c - 1 + j] = x); }); return this; }
  setNumberFormat() { return this; } setFontWeight() { return this; } setBackground() { return this; } setFontColor() { return this; }
  insertCheckboxes() { for (let i = 0; i < this.nr; i++) { const t = (this.sh.data[this.r - 1 + i] ||= []); if (t[0] === '' || t[0] === undefined) t[0] = false; } return this; }
  getRow() { return this.r; }
  sort(spec) { const rows = this.sh.data.slice(this.r - 1, this.r - 1 + this.nr); rows.sort((a, b) => { for (const s of spec) { const d = a[s.column - 1] - b[s.column - 1]; if (d) return d; } return 0; }); this.sh.data.splice(this.r - 1, this.nr, ...rows); return this; } }
class Sheet { constructor(name, data = []) { this.name = name; this.data = data; this.active = 2; }
  getDataRange() { return new Range(this, 1, 1, this.getLastRow(), this.getLastColumn()); }
  getRange(r, c, nr = 1, nc = 1) { return new Range(this, r, c, nr, nc); }
  getLastRow() { let n = this.data.length; while (n && !this.data[n - 1].some(x => x !== '' && x !== undefined)) n--; return n; }
  getLastColumn() { return Math.max(...this.data.map(r => r.length), 1); }
  appendRow(r) { this.data[this.getLastRow()] = r; } setFrozenRows() {} setColumnWidth() {} clearContents() { this.data = []; }
  getActiveRange() { return new Range(this, this.active, 1, 1, 1); } }
const sheets = { Answers: new Sheet('Answers', [['Day', '#', 'Question', 'Tier', 'Answer', 'Also accept', 'Fun fact'], ...bank.map(r => [...r])]) };
const book = { getSheetByName: n => sheets[n], insertSheet: n => (sheets[n] = new Sheet(n)), toast() {} };
let active = sheets.Answers; const props = {}; const triggers = []; const sent = [];
const ui = { alert: () => 'OK', prompt: () => ({ getSelectedButton: () => 'OK', getResponseText: () => '1' }), Button: { OK: 'OK' }, ButtonSet: { OK_CANCEL: 1 }, createMenu: () => ({ addItem() { return this; }, addSeparator() { return this; }, addSubMenu() { return this; }, addToUi() {} }) };
const answerFor = { answers: [
  { answer: 'Simba', tier: 'Freshman', also_accept: [], fun_fact: '', why: 'dup' },
  { answer: 'the simba', tier: 'Freshman', also_accept: [], fun_fact: '', why: 'dup with the' },
  { answer: 'Leo the Lion', tier: 'Upperclass', also_accept: [], fun_fact: '', why: 'dup main' },
  { answer: 'Kion Jr', tier: 'Alumni', also_accept: ['Kion Junior'], fun_fact: 'A test fact', why: 'new' },
  { answer: 'Marshmallow the Lion', tier: 'Legend', also_accept: [], fun_fact: '', why: 'legend not allowed' },
] };
const UrlFetchApp = { fetch(url, o = {}) {
  sent.push({ url, o });
  const res = (code, body) => ({ getResponseCode: () => code, getContentText: () => typeof body === 'string' ? body : JSON.stringify(body) });
  if (url.includes('/admin/misses.json')) return res(200, { misses: [{ prompt: bank[0][2], answer: 'mufasa jr', tries: 4, players: 3 }] });
  if (url.endsWith('/messages/batches') && o.method === 'POST') return res(200, { id: 'msgbatch_1' });
  if (url.endsWith('/messages/batches/msgbatch_1')) return res(200, { id: 'msgbatch_1', processing_status: 'ended', results_url: 'https://api.anthropic.com/v1/messages/batches/msgbatch_1/results' });
  if (url.endsWith('/results')) return res(200, [
    { custom_id: 'd1q1', result: { type: 'succeeded', message: { stop_reason: 'tool_use', usage: { input_tokens: 20000, output_tokens: 3000, server_tool_use: { web_search_requests: 2 } }, content: [{ type: 'text', text: 'ok' }, { type: 'tool_use', name: 'submit_answers', input: answerFor }] } } },
    { custom_id: 'd1q2', result: { type: 'errored', error: { type: 'overloaded_error' } } },
  ].map(x => JSON.stringify(x)).join('\n'));
  return res(404, {});
} };
const ctx = vm.createContext({ console, SpreadsheetApp: { getActive: () => book, getActiveSheet: () => active, getUi: () => ui },
  PropertiesService: { getUserProperties: () => ({ getProperty: k => props[k] ?? null, setProperty: (k, v) => { props[k] = String(v); } }) },
  UrlFetchApp, Utilities: { formatDate: () => '2026-11-30' },
  ScriptApp: { getProjectTriggers: () => triggers, newTrigger: h => ({ timeBased: () => ({ everyMinutes: () => ({ create: () => triggers.push({ getHandlerFunction: () => h }) }) }) }), deleteTrigger: t => triggers.splice(triggers.indexOf(t), 1) } });
vm.runInContext(code, ctx);
assert.throws(() => vm.runInContext('startSearch(["1|1"])', ctx), /API key/);
props.ANTHROPIC_API_KEY = 'sk-test'; props.LD_ADMIN_KEY = 'adm';
vm.runInContext('findForSelection()', ctx); // row 2 = day 1 question 1
const create = sent.find(s => s.url.endsWith('/messages/batches') && s.o.method === 'POST'), body = JSON.parse(create.o.payload);
assert.equal(body.requests.length, 1); assert.equal(body.requests[0].custom_id, 'd1q1');
const p = body.requests[0].params; assert.equal(p.model, 'claude-opus-5-5'); assert.equal(p.tools[0].type, 'web_search_20260209'); assert.equal(p.tools[1].name, 'submit_answers'); assert.equal(p.tools[1].strict, true);
assert.match(p.messages[0].content, /Simba \[Freshman\]/); assert.match(p.messages[0].content, /mufasa jr \[4\]/); assert.equal(create.o.headers['anthropic-version'], '2026-10-21');
assert.equal(triggers.length, 1);
vm.runInContext('findForDay()', ctx); assert.equal(JSON.parse(sent.filter(s => s.o.method === 'POST').at(-1).o.payload).requests.length, 7);
vm.runInContext('checkBatches()', ctx);
const sug = sheets.Suggestions.data.filter(r => r.some(x => x !== '' && x !== undefined));
assert.deepEqual(sug[0], ['Add', 'Day', '#', 'Question', 'Tier', 'Answer', 'Also accept', 'Fun fact', 'Why']);
assert.equal(sug.length, 3, 'two new suggestions, duplicates dropped'); assert.equal(sug[1][5], 'Kion Jr'); assert.equal(sug[1][6], 'Kion Junior'); assert.equal(sug[2][4], 'Upperclass', 'Legend downgraded');
assert.equal(triggers.length, 0, 'timer removed when nothing is pending');
assert.ok(sheets['Finder log'].data.some(r => String(r[1]).includes('overloaded_error')));
assert.ok(sheets['Finder log'].data.some(r => /Approximate cost \$0\.\d\d/.test(String(r[1]))));
const before = sheets.Answers.getLastRow();
sheets.Suggestions.data[1][0] = true; vm.runInContext('addTicked()', ctx);
assert.equal(sheets.Answers.getLastRow(), before + 1); assert.equal(sheets.Suggestions.getLastRow(), 2, 'unticked suggestion stays');
const added = sheets.Answers.data.find(r => r[4] === 'Kion Jr'); assert.deepEqual(added.slice(0, 7), [1, 1, bank[0][2], 'Alumni', 'Kion Jr', 'Kion Junior', 'A test fact']);
const idx = sheets.Answers.data.indexOf(added); assert.equal(sheets.Answers.data[idx - 1][1], 1, 'sorted into question 1 of day 1'); assert.equal(sheets.Answers.data[idx + 1][1], 2, 'before question 2');
vm.runInContext('addAll()', ctx); assert.equal(sheets.Answers.getLastRow(), before + 2); assert.equal(sheets.Suggestions.getLastRow(), 1);
});
