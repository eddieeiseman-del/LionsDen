import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';
import worker, { puzzleFor, dayNumberFor } from '../src/worker.mjs';
import { BANK } from '../src/puzzles.mjs';
import { SITE } from '../src/config.mjs';
import { etDate, resetAt, normalize, matchAnswer, TIERS } from '../public/rules.mjs';
import { homePage, infoPage } from '../src/html.mjs';

function database(){
  const db=new DatabaseSync(':memory:');
  db.exec(readFileSync(new URL('../migrations/0001_initial.sql',import.meta.url),'utf8'));
  db.exec(readFileSync(new URL('../migrations/0002_pause.sql',import.meta.url),'utf8'));
  db.exec(readFileSync(new URL('../migrations/0003_players.sql',import.meta.url),'utf8'));
  db.exec(readFileSync(new URL('../migrations/0004_misses.sql',import.meta.url),'utf8'));
  const prepare=sql=>({
    bind(...args){
      const s=db.prepare(sql);
      return {
        async first(){return s.get(...args)||null},
        async all(){return {results:s.all(...args)}},
        async run(){const r=s.run(...args);return {success:true,meta:{changes:Number(r.changes)}}},
      };
    },
    async first(){return db.prepare(sql).get()||null},
  });
  return{prepare,async batch(statements){db.exec('BEGIN');try{const r=[];for(const s of statements)r.push(await s.run());db.exec('COMMIT');return r}catch(e){db.exec('ROLLBACK');throw e}},close:()=>db.close()};
}
function service(){const env={DB:database(),LOCAL_DEVELOPMENT:'true',ASSETS:{fetch:async()=>new Response('not found',{status:404})}};let cookie='';return{env,async call(path,data,extra={}){const r=await worker.fetch(new Request('http://localhost:3051'+path,{...(data===undefined?{}:{method:'POST',body:JSON.stringify(data),headers:{'Content-Type':'application/json','Cookie':cookie,...extra}}),...(data===undefined?{headers:{Cookie:cookie,...extra}}:{})}),env,{});if(r.headers.get('Set-Cookie'))cookie=r.headers.get('Set-Cookie').split(';')[0];return{status:r.status,body:await r.json()}},cookie:()=>cookie};}

test('New York reset follows DST rather than device midnight',()=>{
  assert.equal(etDate(Date.parse('2026-10-17T03:59:59Z')),'2026-10-16');
  assert.equal(etDate(Date.parse('2026-10-17T04:00:00Z')),'2026-10-17');
  assert.equal(new Date(resetAt('2026-10-17')).toISOString(),'2026-10-18T04:00:00.000Z');
  assert.equal(new Date(resetAt('2026-12-17')).toISOString(),'2026-12-18T05:00:00.000Z');
});
const gem=prompt=>prompt.answers.find(a=>a.tier==='krillion').answer;
test('answer matching normalizes punctuation, uses aliases and avoids short fuzzy guesses',()=>{
  assert.equal(normalize('Bill O’Brien & Co.'),'billobrienandco');
  const coaches=BANK[1][1].answers;
  assert.equal(matchAnswer('JoePa',coaches).answer,'Joe Paterno');
  assert.equal(matchAnswer('joepa',coaches).correction,false);assert.equal(matchAnswer('Hoskns',coaches).correction,true);
  assert.equal(matchAnswer('Hoskns',coaches).answer,'George Hoskins');
  assert.equal(matchAnswer('xyz',coaches),null);
  const greek=BANK[2][5].answers;assert.equal(matchAnswer('Xi',greek).tier,'krillion');assert.equal(matchAnswer('Xo',greek),null);
});
test('question bank: 7 prompts a day, one Legend each, known tiers, no ambiguous aliases',()=>{
  assert.ok(BANK.length>=7);const ids=new Set();
  for(const day of BANK){assert.equal(day.length,7);for(const p of day){
    assert.ok(!ids.has(p.id));ids.add(p.id);assert.ok(p.text.length>8);
    assert.equal(p.answers.filter(a=>a.tier==='krillion').length,1,p.id+' needs exactly one Legend');
    const seen=new Map();
    for(const a of p.answers){assert.ok(TIERS[a.tier],p.id+' tier '+a.tier);
      for(const w of [a.answer,...a.aliases]){const k=normalize(w);assert.ok(k,p.id+' empty answer');if(seen.has(k))assert.equal(seen.get(k),a.answer,`${p.id}: "${w}" is shared by two answers`);seen.set(k,a.answer);}
      assert.equal(matchAnswer(a.answer,p.answers)?.answer,a.answer,`${p.id}: "${a.answer}" does not match itself`);}
  }}
});
test('days rotate from the launch date and wrap around the bank',()=>{
  assert.equal(dayNumberFor(SITE.launchDate),1);
  const d=new Date(SITE.launchDate+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+BANK.length);const wrap=d.toISOString().slice(0,10);
  assert.equal(dayNumberFor(wrap),BANK.length+1);
  assert.equal(puzzleFor(wrap).prompts,BANK[0]);
  assert.equal(puzzleFor('2020-01-01').dayNumber,1);
});
test('seven rounds are scored on server; retries cannot duplicate points; other browsers cannot read the run',async()=>{
  const s=service();let{body:game}=await s.call('/api/start',{});const id=game.runId;const puzzle=puzzleFor(game.date);
  const rejected=await s.call('/api/answer',{runId:id,round:0,answer:'zzzzzzzzzz'});assert.equal(rejected.body.rejected,true);
  for(let i=0;i<7;i++){
    const answer=gem(puzzle.prompts[i]);
    const result=await s.call('/api/answer',{runId:id,round:i,answer,confirm:true,score:99999});assert.equal(result.status,200);assert.equal(result.body.result.score,TIERS.krillion.score);game=result.body.state;
    const duplicate=await s.call('/api/answer',{runId:id,round:i,answer});assert.equal(duplicate.body.alreadyScored,true);assert.equal(duplicate.body.state.results.length,i+1);
    if(i<6){const n=await s.call('/api/next',{runId:id});assert.equal(n.body.round,i+1);}
  }
  assert.equal(game.score,700);assert.equal(game.completed,true);
  const same=await s.call('/api/start',{});assert.equal(same.body.runId,id);
  const review=await s.call('/api/review?run='+id);assert.equal(review.status,200);assert.equal(review.body.betterThan,null);assert.equal(review.body.population,0);
  assert.equal(review.body.prompts[0].answers[0].tier,'krillion');
  const other=service();const missing=await other.call('/api/state?run='+id);assert.equal(missing.status,404);
  const csrf=await s.call('/api/start',{}, {Origin:'https://evil.example'});assert.equal(csrf.status,403);
  s.env.DB.close();other.env.DB.close();
});
test('the prompt list sent before play never includes answers',async()=>{
  const s=service();const{body}=await s.call('/api/today');assert.equal(body.prompts.length,7);assert.ok(!JSON.stringify(body).includes('"answers"'));s.env.DB.close();
});
test('review stays locked, pause is server-side and practice is separate',async()=>{
  const s=service();const{body:g}=await s.call('/api/start',{});
  assert.equal((await s.call('/api/review?run='+g.runId)).status,403);
  const paused=await s.call('/api/pause',{runId:g.runId,paused:true});assert.ok(paused.body.pausedAt);
  const resumed=await s.call('/api/pause',{runId:g.runId,paused:false});assert.equal(resumed.body.pausedAt,null);assert.ok(resumed.body.roundStart>=g.roundStart);
  const practice=await s.call('/api/start',{practice:true});assert.notEqual(practice.body.runId,g.runId);assert.equal(practice.body.mode,'practice');
  s.env.DB.close();
});
test('expired server windows cannot score late answers or be revived by pausing',async()=>{
  const s=service();const{body:g}=await s.call('/api/start',{});
  s.env.LOCAL_DEVELOPMENT='false';
  await s.env.DB.prepare('UPDATE runs SET round_start=? WHERE id=?').bind(Date.now()-30000,g.runId).run();
  const paused=await s.call('/api/pause',{runId:g.runId,paused:true});assert.equal(paused.body.pausedAt,null);
  const late=await s.call('/api/answer',{runId:g.runId,round:0,answer:gem(puzzleFor(g.date).prompts[0]),confirm:true,timeout:true});
  assert.equal(late.body.result.score,0);assert.equal(late.body.state.round,1);s.env.DB.close();
});
test('pages carry the unofficial disclaimer, use original art and have no third-party scripts',async()=>{
  const html=homePage();assert.ok(html.includes('Not affiliated with'));assert.ok(html.includes('/assets/lion.svg'));assert.ok(!/<script[^>]+src="https?:/.test(html));
  assert.ok(!/krillion\.io\/api|llms\.txt|plausible|googletagmanager|clarity\.ms/.test(html));
  assert.ok(homePage({SITE_URL:'https://game.example'}).includes('https://game.example/assets/og.png'));
  for(const path of ['/about','/privacy'])assert.ok(infoPage(path).includes('Not affiliated'));
  const s=service();const robots=await worker.fetch(new Request('http://localhost:3051/robots.txt'),s.env,{});assert.match(await robots.text(),/Sitemap: http:\/\/localhost:3051\/sitemap.xml/);
  const page=await worker.fetch(new Request('http://localhost:3051/'),s.env,{});assert.equal(page.status,200);assert.match(page.headers.get('Content-Type'),/text\/html/);s.env.DB.close();
});
test('leaderboard, nicknames, sync codes and answer shares',async()=>{
  const s=service();const play=async(svc,answer)=>{let{body:g}=await svc.call('/api/start',{});const p=puzzleFor(g.date);let last;
    for(let i=0;i<7;i++){last=await svc.call('/api/answer',{runId:g.runId,round:i,answer:answer(p.prompts[i]),confirm:true});if(i<6)await svc.call('/api/next',{runId:g.runId});}return last.body;};
  // first player: all Legend answers
  const first=await play(s,gem);assert.equal(first.state.score,700);assert.deepEqual(first.result.share,{percent:100,same:1,total:1});
  assert.equal((await s.call('/api/me/name',{nickname:'fuck'})).status,400);
  assert.equal((await s.call('/api/me/name',{nickname:'<b>x</b>'})).status,400);
  const named=await s.call('/api/me/name',{nickname:'Eddie'});assert.equal(named.body.nickname,'Eddie');assert.match(named.body.code,/^[A-Z2-9]{5}-[A-Z2-9]{5}$/);
  assert.equal(named.body.history.length,1);assert.equal(named.body.history[0].score,700);
  // a second browser in the same database gives a common answer
  const t=service();t.env.DB=s.env.DB;const second=await play(t,p=>p.answers.find(a=>a.tier==='plankton').answer);
  assert.equal(second.result.share.total,2);
  const board=(await t.call('/api/leaderboard')).body;assert.equal(board.finishers,2);assert.equal(board.today.length,1);assert.equal(board.today[0].name,'Eddie');assert.equal(board.today[0].stop,'Mount Nittany Summit');assert.equal(board.today[0].you,false);assert.ok(!JSON.stringify(board).includes('-4'));
  const review=(await t.call('/api/review?run='+second.state.runId)).body;assert.equal(review.prompts[0].players,2);assert.equal(review.prompts[0].answers.find(a=>a.tier==='krillion').percent,50);
  // restoring the code on the second browser switches it to Eddie's history
  assert.equal((await t.call('/api/me/restore',{code:'AAAAA-AAAAA'})).status,404);
  const restored=await t.call('/api/me/restore',{code:named.body.code.toLowerCase().replace('-',' ')});assert.equal(restored.status,200);
  const meNow=(await t.call('/api/me')).body;assert.equal(meNow.nickname,'Eddie');assert.equal(meNow.history[0].score,700);
  s.env.DB.close();
});
test('answer sheet: parses the sheet, keeps built-in days it leaves incomplete, reports problems',async()=>{
  const { bankFromCsv, parseCsv } = await import('../src/bank.mjs');
  assert.deepEqual(parseCsv('a,"b, ""c""",d\n1,"two\nlines",3\n'),[['a','b, "c"','d'],['1','two\nlines','3']]);
  const rows=['Day,#,Question,Tier,Answer,Also accept,Fun fact'];
  for(let q=1;q<=7;q++)rows.push(`1,${q},Question ${q},Freshman,Alpha${q},"A${q}; Alef${q}",`,`1,${q},Question ${q},Legend,Omega${q},,"A gem, really"`);
  rows.push('2,1,Only one question,Legend,Lonely,,','3,1,Bad,Wizard,Nope,,');
  const { bank, source, problems } = bankFromCsv(rows.join('\n'), BANK);
  assert.equal(source,'sheet');assert.equal(bank.length,BANK.length);
  assert.equal(bank[0][0].text,'Question 1');assert.deepEqual(bank[0][0].answers[0].aliases,['A1','Alef1']);
  assert.equal(bank[0][6].answers[1].tier,'krillion');assert.equal(bank[0][6].answers[1].quip,'A gem, really');
  assert.equal(bank[1],BANK[1],'an incomplete day falls back to the built-in day');
  assert.ok(problems.some(p=>p.includes('Day 2')));assert.ok(problems.some(p=>p.includes('unknown tier')));
  assert.equal(matchAnswer('alef3',bank[0][2].answers).answer,'Alpha3');
  assert.equal(bankFromCsv('nothing,useful\n1,2',BANK).bank,BANK);
});
test('unlisted answers are logged and shown only on the keyed admin page',async()=>{
  const s=service();s.env.ADMIN_KEY='test-key-123';const{body:game}=await s.call('/api/start',{});
  await s.call('/api/answer',{runId:game.runId,round:0,answer:'Definitely Not An Answer'});
  assert.equal((await worker.fetch(new Request('http://localhost:3051/admin'),s.env,{})).status,404);
  assert.equal((await worker.fetch(new Request('http://localhost:3051/admin?key=wrong-key-12'),s.env,{})).status,404);
  const page=await (await worker.fetch(new Request('http://localhost:3051/admin?key=test-key-123'),s.env,{})).text();
  assert.match(page,/definitely not an answer/);assert.match(page,new RegExp(puzzleFor(game.date).prompts[0].text.replace(/[.*+?^${}()|[\]\\]/g,'\\$&').replace(/'/g,'&#39;').replace(/"/g,'&quot;')));
  const health=await (await worker.fetch(new Request('http://localhost:3051/api/health'),s.env,{})).json();assert.equal(health.bank.source,'built-in');
});
test('the answer finder can read unlisted answers as JSON with the admin key',async()=>{
  const s=service();s.env.ADMIN_KEY='test-key-123';const{body:game}=await s.call('/api/start',{});
  await s.call('/api/answer',{runId:game.runId,round:0,answer:'Some Unlisted Thing'});
  assert.equal((await worker.fetch(new Request('http://localhost:3051/admin/misses.json'),s.env,{})).status,404);
  const data=await (await worker.fetch(new Request('http://localhost:3051/admin/misses.json?key=test-key-123'),s.env,{})).json();
  assert.equal(data.misses[0].answer,'some unlisted thing');assert.equal(data.misses[0].prompt,puzzleFor(game.date).prompts[0].text);assert.equal(data.misses[0].tries,1);
});
