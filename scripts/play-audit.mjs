// Plays a full daily dig in Chromium and saves screenshots.
// Usage: node scripts/play-audit.mjs [baseUrl] [outputDir]   (server from `npm run dev`)
import { chromium } from 'playwright';
import { mkdir } from 'node:fs/promises';
import assert from 'node:assert/strict';
import { BANK } from '../src/puzzles.mjs';

const base = process.argv[2] || 'http://localhost:3051', out = process.argv[3] || 'output/screens';
await mkdir(out, { recursive: true });
const browser = await chromium.launch({ headless: true, ...(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {}) });
const tiersToTry = ['krillion', 'plankton', 'schooler', 'rare', 'deepcut', 'tooclever', 'miss'];
const state = page => page.evaluate(() => JSON.parse(window.render_game_to_text()));
const waitPhase = (page, phases) => page.waitForFunction(p => p.includes(JSON.parse(window.render_game_to_text()).phase), phases, { timeout: 20000 });

for (const [label, viewport] of [['desktop', { width: 1280, height: 800 }], ['mobile', { width: 390, height: 844 }]]) {
  const context = await browser.newContext({ viewport, deviceScaleFactor: 1 });
  const page = await context.newPage();
  const errors = []; page.on('pageerror', e => errors.push(e.message)); page.on('console', m => m.type() === 'error' && errors.push(m.text()));
  await page.goto(base + '/?test');
  await page.waitForFunction(() => window.render_game_to_text && document.getElementById('day-number').textContent.includes('#'));
  await page.waitForTimeout(600);
  await page.screenshot({ path: `${out}/${label}-1-intro.png` });
  const day = Number((await page.textContent('#day-number')).replace(/\D/g, ''));
  const prompts = BANK[(day - 1) % BANK.length];
  await page.click('#start-btn', { force: true });
  for (let round = 0; round < 7; round++) {
    await page.evaluate(() => window.advanceTime(3500));
    await waitPhase(page, ['answering']);
    const s = await state(page);
    assert.equal(s.prompt, prompts[round].text);
    const want = tiersToTry[round], pick = prompts[round].answers.find(a => a.tier === want);
    const answer = pick ? pick.answer : 'definitely not an answer';
    await page.fill('#answer', answer);
    if (round === 0) await page.screenshot({ path: `${out}/${label}-2-prompt.png` });
    await page.click('#submit-btn');
    if (!pick) { // a miss is rejected first; then let the clock run out
      await page.waitForFunction(() => document.getElementById('answer-status').textContent.includes('try again'));
      if (round === 6) await page.screenshot({ path: `${out}/${label}-4-rejected.png` });
      await page.evaluate(() => window.advanceTime(26000));
    }
    if (round === 0) { await page.waitForTimeout(25); await page.screenshot({ path: `${out}/${label}-3-plunge.png` }); }
    await waitPhase(page, ['landed']);
    await page.waitForTimeout(1200);
    if (round === 0 || round === 3 || round === 4) await page.screenshot({ path: `${out}/${label}-5-landed-${want}.png` });
    await page.click('#next-btn', { force: true });
  }
  await waitPhase(page, ['done']);
  await page.waitForTimeout(500);
  const final = await state(page);
  console.log(label, 'score', final.score, final.results.map(r => r.tier || 'miss').join(','));
  await page.screenshot({ path: `${out}/${label}-6-results.png` });
  await page.screenshot({ path: `${out}/${label}-7-results-full.png`, fullPage: true });
  await page.click('#results [data-review="0"]');
  await page.waitForSelector('.review-list li');
  await page.locator('.review-expanded').first().screenshot({ path: `${out}/${label}-8-answer-sheet.png` });
  assert.deepEqual(errors, [], 'browser errors: ' + errors.join('\n'));
  await context.close();
}
await browser.close();
console.log('Screens saved to', out);
