/**
 * Lion's Den answer finder (Google Apps Script, bound to the answer bank Sheet).
 *
 * Adds a "Lion's Den" menu. For the questions you pick, Claude looks for more correct answers
 * (checking facts with web search) plus any correct answers players typed that weren't on the
 * list, and puts them in a "Suggestions" tab. Tick the ones you want, or use "Add all", and they
 * move into the Answers tab, which the game reads every few minutes.
 *
 * Requests go through the Claude Message Batches API: half price, and no Apps Script time limits.
 * Results usually arrive in 5-30 minutes; a timer checks every 5 minutes and stops itself after.
 *
 * Setup: Extensions > Apps Script, replace Code.gs with this file, save, reload the Sheet, then
 * Lion's Den > Settings > Set Claude API key. Raw HTTP is used because Apps Script has no official
 * Anthropic SDK.
 */

const MODEL = 'claude-opus-5-5';
const API = 'https://api.anthropic.com/v1';
const API_VERSION = '2026-10-21';
const GAME_URL = 'https://lions-den.lions-den.workers.dev';
const ANSWERS = 'Answers', SUGGESTIONS = 'Suggestions', LOG = 'Finder log';
const TIERS = ['Freshman', 'Overthinker', 'Upperclass', "Dean's List", 'Alumni', 'Legend'];
const SUGGESTION_HEADER = ['Add', 'Day', '#', 'Question', 'Tier', 'Answer', 'Also accept', 'Fun fact', 'Why'];

// ---------- Menu ----------
function onOpen() {
  SpreadsheetApp.getUi().createMenu("Lion's Den")
    .addItem('Find more answers: selected question', 'findForSelection')
    .addItem('Find more answers: one day…', 'findForDay')
    .addItem('Find more answers: every question', 'findForAll')
    .addSeparator()
    .addItem('Add ticked suggestions to Answers', 'addTicked')
    .addItem('Add ALL suggestions to Answers', 'addAll')
    .addItem('Check for finished results now', 'checkBatches')
    .addSeparator()
    .addSubMenu(SpreadsheetApp.getUi().createMenu('Settings')
      .addItem('Set Claude API key', 'setApiKey')
      .addItem('Set game admin key (adds what players typed)', 'setAdminKey')
      .addItem('Set answers to look for per question', 'setPerQuestion')
      .addItem('Turn web search on or off', 'toggleWebSearch'))
    .addToUi();
}

// ---------- Settings (stored per user, never in the Sheet) ----------
const props = () => PropertiesService.getUserProperties();
function setApiKey() { promptSetting('ANTHROPIC_API_KEY', 'Paste your Claude API key (from console.anthropic.com). It is stored privately for your Google account, not in the Sheet.'); }
function setAdminKey() { promptSetting('LD_ADMIN_KEY', 'Paste the ADMIN_KEY you set in Cloudflare. The finder then also checks what players typed that was not accepted.'); }
function setPerQuestion() { promptSetting('LD_PER_QUESTION', 'How many new answers to look for per question (10-120, default 50)?'); }
function toggleWebSearch() {
  const off = props().getProperty('LD_NO_WEB') === '1';
  props().setProperty('LD_NO_WEB', off ? '0' : '1');
  SpreadsheetApp.getUi().alert(off ? 'Web search is ON: answers are fact-checked online (slower, a little more expensive).' : 'Web search is OFF: answers come from what Claude already knows.');
}
function promptSetting(key, message) {
  const ui = SpreadsheetApp.getUi(), r = ui.prompt(message, ui.ButtonSet.OK_CANCEL);
  if (r.getSelectedButton() !== ui.Button.OK) return;
  const value = r.getResponseText().trim();
  if (value) { props().setProperty(key, value); ui.alert('Saved.'); }
}
function apiKey() {
  const key = props().getProperty('ANTHROPIC_API_KEY');
  if (!key) throw new Error('Set your Claude API key first: Lion\'s Den > Settings > Set Claude API key.');
  return key;
}
function perQuestion() { const n = parseInt(props().getProperty('LD_PER_QUESTION'), 10); return n >= 10 && n <= 120 ? n : 50; }

// ---------- Reading the bank ----------
function sheet(name) { return SpreadsheetApp.getActive().getSheetByName(name); }
function columns(header) {
  const find = (...names) => header.findIndex(h => names.includes(String(h).trim().toLowerCase()));
  return { day: find('day'), q: find('#'), text: find('question'), tier: find('tier'), answer: find('answer'), aliases: find('also accept'), quip: find('fun fact') };
}
/** Every question in the Answers tab: { 'day|q': { day, q, text, answers: [{answer, tier, aliases}] } } */
function readQuestions() {
  const values = sheet(ANSWERS).getDataRange().getValues(), c = columns(values[0]), out = {};
  for (const row of values.slice(1)) {
    const day = parseInt(row[c.day], 10), q = parseInt(row[c.q], 10);
    if (!(day >= 1) || !(q >= 1 && q <= 7)) continue;
    const id = day + '|' + q;
    out[id] = out[id] || { day, q, text: '', answers: [] };
    if (!out[id].text && row[c.text]) out[id].text = String(row[c.text]);
    if (row[c.answer]) out[id].answers.push({ answer: String(row[c.answer]), tier: String(row[c.tier]), aliases: String(row[c.aliases] || '') });
  }
  return out;
}
/** Same idea as the game's matching: case, punctuation, "the" and a plural "s" don't matter. */
function keyOf(text) {
  return String(text).normalize('NFKD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/&/g, ' and ')
    .replace(/['’‘`]/g, '').replace(/^\s*(the|a|an)\s+/, '').replace(/[^a-z0-9]/g, '').replace(/(?<!s)s$/, '');
}
function knownKeys(question) {
  const keys = new Set();
  for (const a of question.answers) [a.answer, ...a.aliases.split(/[;|]/)].forEach(x => x.trim() && keys.add(keyOf(x)));
  return keys;
}

// ---------- Starting a search ----------
function findForSelection() {
  const s = SpreadsheetApp.getActiveSheet(), row = s.getActiveRange().getRow();
  const header = s.getRange(1, 1, 1, s.getLastColumn()).getValues()[0], c = columns(header);
  if (row < 2 || c.day < 0 || c.q < 0) return SpreadsheetApp.getUi().alert('Click a row of the question first (in Answers or Suggestions).');
  const values = s.getRange(row, 1, 1, s.getLastColumn()).getValues()[0];
  startSearch([values[c.day] + '|' + values[c.q]]);
}
function findForDay() {
  const ui = SpreadsheetApp.getUi(), r = ui.prompt('Which day? (a number, like 3)', ui.ButtonSet.OK_CANCEL);
  if (r.getSelectedButton() !== ui.Button.OK) return;
  const day = parseInt(r.getResponseText(), 10);
  startSearch(Object.keys(readQuestions()).filter(id => id.startsWith(day + '|')));
}
function findForAll() {
  const ids = Object.keys(readQuestions()), ui = SpreadsheetApp.getUi();
  const ok = ui.alert(`Look for more answers to all ${ids.length} questions?`, `This sends one request per question. With web search on it typically costs about $0.10–0.25 per question on your Claude account (about $${Math.round(ids.length * 0.1)}–${Math.round(ids.length * 0.25)} in total). Results arrive in the Suggestions tab within about an hour.`, ui.ButtonSet.OK_CANCEL);
  if (ok === ui.Button.OK) startSearch(ids);
}
function startSearch(ids) {
  const questions = readQuestions(), misses = playerMisses(), requests = [];
  for (const id of ids) {
    const question = questions[id];
    if (!question || !question.text) continue;
    requests.push({ custom_id: `d${question.day}q${question.q}`, params: requestFor(question, misses[question.text.toLowerCase()] || []) });
  }
  if (!requests.length) return SpreadsheetApp.getUi().alert('No questions found for that choice.');
  const batch = call('POST', '/messages/batches', { requests });
  const pending = JSON.parse(props().getProperty('LD_BATCHES') || '[]');
  pending.push(batch.id);
  props().setProperty('LD_BATCHES', JSON.stringify(pending));
  ensureTimer();
  log(`Started a search for ${requests.length} question(s). Batch ${batch.id}.`);
  SpreadsheetApp.getActive().toast(`Searching ${requests.length} question(s). New answers will appear in the Suggestions tab, usually within 5–30 minutes.`, "Lion's Den", 10);
}

/** What players typed that wasn't accepted, from the game's admin page (optional). */
function playerMisses() {
  const key = props().getProperty('LD_ADMIN_KEY');
  if (!key) return {};
  try {
    const r = UrlFetchApp.fetch(`${GAME_URL}/admin/misses.json?days=60&key=${encodeURIComponent(key)}`, { muteHttpExceptions: true });
    if (r.getResponseCode() !== 200) { log(`Couldn't read player answers from the game (HTTP ${r.getResponseCode()}). Check the admin key.`); return {}; }
    const out = {};
    for (const m of JSON.parse(r.getContentText()).misses) (out[m.prompt.toLowerCase()] = out[m.prompt.toLowerCase()] || []).push(m);
    return out;
  } catch (e) { log('Couldn\'t reach the game for player answers: ' + e.message); return {}; }
}

// ---------- The request to Claude ----------
const SYSTEM = `You build answer lists for Lion's Den, an unofficial daily Penn State trivia game modeled on Krillion. Each round shows a prompt like "Name a residence hall"; a player has 25 seconds to type one answer. Any correct answer on the list scores, and rarer answers score more:
- Freshman (10): the obvious answers most players type.
- Overthinker (15): the "obscure" answer lots of people think only they know.
- Upperclass (30): solid answers someone who knows Penn State gives.
- Dean's List (60): uncommon but fair.
- Alumni (85): deep cuts few people know.
Each prompt already has one Legend (100); never add another.

Players feel cheated when a reasonable, correct answer isn't accepted, so lists should be broad: casual names, student slang and nicknames count, as long as the answer is correct for the prompt. Accuracy still beats count: leave out anything you are not confident is true, and for people, places, businesses, events and records, check with web search when you are unsure. For local businesses, include only ones that exist today unless the prompt allows past ones. Never include an answer that is already on the list under any spelling.`;

const SUBMIT_TOOL = {
  name: 'submit_answers',
  description: 'Submit the new answers for this prompt. Call it exactly once, after any research, as your final step.',
  strict: true,
  input_schema: {
    type: 'object', additionalProperties: false, required: ['answers'],
    properties: { answers: { type: 'array', items: {
      type: 'object', additionalProperties: false, required: ['answer', 'tier', 'also_accept', 'fun_fact', 'why'],
      properties: {
        answer: { type: 'string', description: 'The answer as players should see it.' },
        tier: { type: 'string', enum: ['Freshman', 'Overthinker', 'Upperclass', "Dean's List", 'Alumni'] },
        also_accept: { type: 'array', items: { type: 'string' }, description: 'Other spellings, nicknames, abbreviations. Empty if none.' },
        fun_fact: { type: 'string', description: 'Optional short true fact shown after the answer; empty string if none.' },
        why: { type: 'string', description: 'A few words on why it is correct, or the source checked.' },
      },
    } } },
  },
};

function requestFor(question, misses) {
  const list = question.answers.map(a => `- ${a.answer} [${a.tier}]${a.aliases ? ' (also: ' + a.aliases + ')' : ''}`).join('\n');
  const typed = misses.length
    ? `\n\nPlayers typed these and they were NOT accepted (times typed in brackets). Include every one that is actually a correct answer, using the normal spelling, and put the player's spelling in also_accept if it differs:\n${misses.map(m => `- ${m.answer} [${m.tries}]`).join('\n')}`
    : '';
  const tools = [SUBMIT_TOOL];
  if (props().getProperty('LD_NO_WEB') !== '1') tools.unshift({ type: 'web_search_20260209', name: 'web_search', max_uses: 5 });
  return {
    model: MODEL,
    max_tokens: 16000,
    output_config: { effort: 'medium' },
    system: SYSTEM,
    tools,
    messages: [{ role: 'user', content: `Prompt: "${question.text}"\n\nAlready on the list (${question.answers.length}):\n${list}${typed}\n\nFind up to ${perQuestion()} more correct answers that a Penn State student or fan might type for this prompt. Today's date is ${Utilities.formatDate(new Date(), 'America/New_York', 'yyyy-MM-dd')}. Then call submit_answers once with all of them.` }],
  };
}

// ---------- Collecting results ----------
function ensureTimer() {
  if (ScriptApp.getProjectTriggers().some(t => t.getHandlerFunction() === 'checkBatches')) return;
  ScriptApp.newTrigger('checkBatches').timeBased().everyMinutes(5).create();
}
function checkBatches() {
  const pending = JSON.parse(props().getProperty('LD_BATCHES') || '[]'), still = [];
  for (const id of pending) {
    const batch = call('GET', `/messages/batches/${id}`);
    if (batch.processing_status !== 'ended') { still.push(id); continue; }
    importResults(batch);
  }
  props().setProperty('LD_BATCHES', JSON.stringify(still));
  if (!still.length) for (const t of ScriptApp.getProjectTriggers()) if (t.getHandlerFunction() === 'checkBatches') ScriptApp.deleteTrigger(t);
}
function importResults(batch) {
  const text = UrlFetchApp.fetch(batch.results_url, { headers: headers(), muteHttpExceptions: true }).getContentText();
  const questions = readQuestions(), suggestions = suggestionSheet();
  const queued = new Set(suggestions.getDataRange().getValues().slice(1).map(r => r[1] + '|' + r[2] + '|' + keyOf(r[5])));
  const rows = []; let failed = 0, cost = 0;
  for (const line of text.split('\n').filter(Boolean)) {
    const item = JSON.parse(line), m = /^d(\d+)q(\d+)$/.exec(item.custom_id), question = m && questions[m[1] + '|' + m[2]];
    if (item.result.type !== 'succeeded' || !question) { failed++; log(`${item.custom_id}: ${item.result.type}${item.result.error ? ' — ' + JSON.stringify(item.result.error) : ''}`); continue; }
    const message = item.result.message, usage = message.usage || {};
    cost += ((usage.input_tokens || 0) + (usage.cache_creation_input_tokens || 0)) * 2e-6 + (usage.cache_read_input_tokens || 0) * 0.1e-6 + (usage.output_tokens || 0) * 10e-6 + ((usage.server_tool_use || {}).web_search_requests || 0) * 0.01;
    const submit = (message.content || []).find(b => b.type === 'tool_use' && b.name === 'submit_answers');
    if (!submit) { failed++; log(`${item.custom_id}: no answers returned (stop reason ${message.stop_reason}).`); continue; }
    const seen = knownKeys(question);
    for (const a of (submit.input.answers || [])) {
      const k = keyOf(a.answer);
      if (!k || seen.has(k) || queued.has(question.day + '|' + question.q + '|' + k)) continue;
      seen.add(k); (a.also_accept || []).forEach(x => seen.add(keyOf(x)));
      const tier = TIERS.includes(a.tier) && a.tier !== 'Legend' ? a.tier : 'Upperclass';
      rows.push([false, question.day, question.q, question.text, tier, a.answer, (a.also_accept || []).join('; '), a.fun_fact || '', a.why || '']);
    }
  }
  if (rows.length) suggestions.getRange(suggestions.getLastRow() + 1, 1, rows.length, SUGGESTION_HEADER.length).setValues(rows);
  if (suggestions.getLastRow() > 1) suggestions.getRange(2, 1, suggestions.getLastRow() - 1, 1).insertCheckboxes();
  log(`Batch ${batch.id} finished: ${rows.length} new suggestion(s)${failed ? `, ${failed} question(s) failed (see above)` : ''}. Approximate cost $${cost.toFixed(2)}.`);
  SpreadsheetApp.getActive().toast(`${rows.length} new answer suggestions are in the Suggestions tab.`, "Lion's Den", 10);
}

// ---------- Approving ----------
function addTicked() { moveSuggestions(false); }
function addAll() {
  const ui = SpreadsheetApp.getUi();
  if (ui.alert('Add every suggestion to the Answers tab?', 'They go live in the game within a few minutes.', ui.ButtonSet.OK_CANCEL) === ui.Button.OK) moveSuggestions(true);
}
function moveSuggestions(all) {
  const suggestions = suggestionSheet(), values = suggestions.getDataRange().getValues();
  const answers = sheet(ANSWERS), header = answers.getRange(1, 1, 1, answers.getLastColumn()).getValues()[0], c = columns(header);
  const questions = readQuestions(), keys = {}, add = [], keep = [values[0]];
  for (const row of values.slice(1)) {
    if (!(all || row[0] === true) || !row[5]) { if (row[5]) keep.push(row); continue; }
    const id = row[1] + '|' + row[2], question = questions[id];
    keys[id] = keys[id] || (question ? knownKeys(question) : new Set());
    if (keys[id].has(keyOf(row[5]))) continue;
    keys[id].add(keyOf(row[5]));
    const out = new Array(header.length).fill('');
    out[c.day] = row[1]; out[c.q] = row[2]; out[c.text] = row[3]; out[c.tier] = row[4]; out[c.answer] = row[5];
    if (c.aliases >= 0) out[c.aliases] = row[6];
    if (c.quip >= 0) out[c.quip] = row[7];
    add.push(out);
  }
  if (!add.length) return SpreadsheetApp.getUi().alert(all ? 'There are no suggestions to add.' : 'Tick the Add box on the suggestions you want first.');
  const start = answers.getLastRow() + 1;
  answers.getRange(start, 1, add.length, header.length).setNumberFormat('@').setValues(add.map(r => r.map(String)));
  answers.getRange(start, c.day + 1, add.length, 2).setNumberFormat('0').setValues(add.map(r => [Number(r[c.day]), Number(r[c.q])]));
  answers.getRange(2, 1, answers.getLastRow() - 1, header.length).sort([{ column: c.day + 1, ascending: true }, { column: c.q + 1, ascending: true }]);
  suggestions.clearContents();
  suggestions.getRange(1, 1, keep.length, SUGGESTION_HEADER.length).setValues(keep);
  if (keep.length > 1) suggestions.getRange(2, 1, keep.length - 1, 1).insertCheckboxes();
  log(`Added ${add.length} answer(s) to the Answers tab.`);
  SpreadsheetApp.getActive().toast(`Added ${add.length} answers. They go live in the game within a few minutes.`, "Lion's Den", 8);
}

// ---------- Helpers ----------
function suggestionSheet() {
  let s = sheet(SUGGESTIONS);
  if (!s) {
    s = SpreadsheetApp.getActive().insertSheet(SUGGESTIONS);
    s.getRange(1, 1, 1, SUGGESTION_HEADER.length).setValues([SUGGESTION_HEADER]).setFontWeight('bold').setBackground('#0b2150').setFontColor('#ffffff');
    s.setFrozenRows(1);
    [50, 45, 35, 320, 95, 220, 220, 260, 260].forEach((w, i) => s.setColumnWidth(i + 1, w));
  }
  return s;
}
function log(message) {
  let s = sheet(LOG);
  if (!s) { s = SpreadsheetApp.getActive().insertSheet(LOG); s.appendRow(['When', 'What']); s.setFrozenRows(1); s.setColumnWidth(2, 700); }
  s.appendRow([new Date(), message]);
}
function headers() { return { 'x-api-key': apiKey(), 'anthropic-version': API_VERSION, 'content-type': 'application/json' }; }
function call(method, path, body) {
  const options = { method, headers: headers(), muteHttpExceptions: true };
  if (body) options.payload = JSON.stringify(body);
  const r = UrlFetchApp.fetch(API + path, options);
  const code = r.getResponseCode(), data = JSON.parse(r.getContentText() || '{}');
  if (code >= 300) {
    const msg = (data.error && data.error.message) || r.getContentText().slice(0, 300);
    log(`Claude API error ${code}: ${msg}`);
    throw new Error(code === 401 ? 'The Claude API key was rejected. Set it again under Lion\'s Den > Settings.' : `Claude API error ${code}: ${msg}`);
  }
  return data;
}
