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
  db.exec(readFileSync(new URL('../migrations/0005_answer_store.sql',import.meta.url),'utf8'));
  db.exec(readFileSync(new URL('../migrations/0006_knowledge_base.sql',import.meta.url),'utf8'));
  db.exec(readFileSync(new URL('../migrations/0007_linked_questions.sql',import.meta.url),'utf8'));
  db.exec(readFileSync(new URL('../migrations/0008_read_efficiency.sql',import.meta.url),'utf8'));
  db.exec(readFileSync(new URL('../migrations/0009_schedule.sql',import.meta.url),'utf8'));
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
  const login=await (await worker.fetch(new Request('http://localhost:3051/admin'),s.env,{})).text();assert.match(login,/type="password"/);assert.doesNotMatch(login,/definitely not an answer/);
  const wrong=await (await worker.fetch(new Request('http://localhost:3051/admin?key=wrong-key-12'),s.env,{})).text();assert.match(wrong,/didn't match/);assert.doesNotMatch(wrong,/definitely not an answer/);
  assert.equal((await worker.fetch(new Request('http://localhost:3051/admin'),{...s.env,ADMIN_KEY:''},{})).status,404,'no admin page until a key is set');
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
test('unlisted answers: verified by the model, saved, reused, and wrong guesses cached',async()=>{
  const { clearCache } = await import('../src/answer-store.mjs');clearCache();
  const calls=[];let reply=null;
  const fake={beta:{messages:{parse:async params=>{calls.push(params);if(reply instanceof Error)throw reply;return{stop_reason:'end_turn',parsed_output:reply}}}}};
  const a=service();a.env.ANTHROPIC_CLIENT=fake;
  let{body:game}=await a.call('/api/start',{});const prompt=puzzleFor(game.date).prompts[0];
  // 1. A correct answer that isn't listed: the model confirms it, the player scores, it's stored.
  reply={is_valid:true,canonical_name:'Zebra Test Answer',rarity_score:55,reason:'Correct.'};
  let r=await a.call('/api/answer',{runId:game.runId,round:0,answer:'zebra test answr'});
  assert.equal(r.body.result.answer,'Zebra Test Answer');assert.equal(r.body.result.tier,'rare');assert.equal(r.body.result.score,60);assert.equal(r.body.result.verified,true);
  assert.equal(calls.length,1);assert.equal(calls[0].model,'claude-haiku-5-5');assert.equal(calls[0].fallbacks,undefined,'Haiku has no server-side fallback');assert.equal(calls[0].output_config.effort,'low');assert.match(calls[0].messages[0].content,/zebra test answr/);
  const row=await a.env.DB.prepare('SELECT * FROM bank_answers WHERE canonical_name=?').bind('Zebra Test Answer').first();
  assert.equal(row.source,'ai_verified');assert.equal(row.rarity_score,55);assert.equal(row.hit_count,1);
  assert.ok(await a.env.DB.prepare("SELECT 1 FROM bank_aliases WHERE alias='zebra test answr'").first());
  // 2. Another player types the same thing: matched from the store, no model call.
  const b=service();b.env.DB=a.env.DB;b.env.ANTHROPIC_CLIENT=fake;clearCache();
  let{body:g2}=await b.call('/api/start',{});
  r=await b.call('/api/answer',{runId:g2.runId,round:0,answer:'Zebra Test Answer'});
  assert.equal(r.body.result.score,60);assert.equal(calls.length,1);
  assert.equal((await a.env.DB.prepare('SELECT hit_count FROM bank_answers WHERE canonical_name=?').bind('Zebra Test Answer').first()).hit_count,2);
  // 3. A wrong guess is rejected once by the model, then from the cache.
  reply={is_valid:false,canonical_name:'',rarity_score:1,reason:'Not a match.'};
  await b.call('/api/next',{runId:g2.runId});
  r=await b.call('/api/answer',{runId:g2.runId,round:1,answer:'Qxv Wrongo Zzq'});assert.equal(r.body.rejected,true);assert.equal(calls.length,2);
  r=await b.call('/api/answer',{runId:g2.runId,round:1,answer:'qxv wrongo zzqs'});assert.equal(r.body.rejected,true);assert.equal(calls.length,2,'cached rejection costs no call');
  assert.equal((await a.env.DB.prepare('SELECT times FROM rejected_answers').first()).times,2);
  // 4. The model names an answer that's already listed: the player's spelling becomes an alias.
  const p1=puzzleFor(game.date).prompts[1], listed=p1.answers.find(x=>x.tier==='schooler')||p1.answers[0];
  reply={is_valid:true,canonical_name:listed.answer,rarity_score:30,reason:'Same thing.'};
  r=await b.call('/api/answer',{runId:g2.runId,round:1,answer:'Qqzz Nickname'});
  assert.equal(r.body.result.answer,listed.answer);assert.equal(r.body.result.tier,listed.tier);
  const alias=await a.env.DB.prepare("SELECT canonical_key FROM bank_aliases WHERE alias='Qqzz Nickname'").first();assert.ok(alias);
  // 5. A failed check rejects without caching, so it can be tried again.
  reply=new Error('timeout');
  await b.call('/api/next',{runId:g2.runId});
  r=await b.call('/api/answer',{runId:g2.runId,round:2,answer:'Pqxv Freshy Gzz'});assert.equal(r.body.rejected,true);
  assert.equal(await a.env.DB.prepare("SELECT 1 FROM rejected_answers WHERE raw='Pqxv Freshy Gzz'").first(),null);
  // 6. Per-run limit stops further calls.
  b.env.VALIDATIONS_PER_RUN='0';const before=calls.length;
  r=await b.call('/api/answer',{runId:g2.runId,round:2,answer:'Kqxv Anoth Gzz'});assert.equal(r.body.rejected,true);assert.equal(calls.length,before);
  // 7. pending_review answers don't score until approved.
  const qk=(await import('../src/answer-store.mjs')).questionKey(puzzleFor(game.date).prompts[2].text);
  await a.env.DB.prepare("INSERT INTO bank_answers(question_key,canonical_key,canonical_name,question_text,tier,source,created_at,updated_at) VALUES(?,?,?,?,?,?,1,1)").bind(qk,'pendingthingx','Pending Thing X','q','rare','pending_review').run();clearCache();
  r=await b.call('/api/answer',{runId:g2.runId,round:2,answer:'Pending Thing X'});assert.equal(r.body.rejected,true);
  // The answer sheet includes stored answers.
  b.env.VALIDATIONS_PER_RUN='10';
});
test('admin can approve pending answers and remove stored ones',async()=>{
  const { clearCache, questionKey } = await import('../src/answer-store.mjs');clearCache();
  const s=service();s.env.ADMIN_KEY='test-key-123';const{body:game}=await s.call('/api/start',{});const p=puzzleFor(game.date).prompts[0],qk=questionKey(p.text);
  await s.env.DB.prepare("INSERT INTO bank_answers(question_key,canonical_key,canonical_name,question_text,tier,source,created_at,updated_at) VALUES(?,?,?,?,?,?,1,1)").bind(qk,'pendingonex','Pending One X',p.text,'rare','pending_review').run();
  const post=(action,a,key='test-key-123')=>worker.fetch(new Request('http://localhost:3051/admin',{method:'POST',body:new URLSearchParams({key,q:qk,a,action})}),s.env,{});
  assert.equal((await post('approve','pendingonex','wrong-key-12')).status,404);
  const page=await (await worker.fetch(new Request('http://localhost:3051/admin?key=test-key-123'),s.env,{})).text();assert.match(page,/Pending One X/);assert.match(page,/waiting for review/);
  assert.equal((await post('approve','pendingonex')).status,303);
  let r=await s.call('/api/answer',{runId:game.runId,round:0,answer:'Pending One X'});assert.equal(r.body.result.score,60);
  await post('remove','pendingonex');clearCache();
  assert.equal(await s.env.DB.prepare("SELECT 1 FROM bank_answers WHERE canonical_key='pendingonex'").first(),null);
  assert.equal((await s.env.DB.prepare("SELECT reason FROM rejected_answers WHERE input_key='pendingonex'").first()).reason,'Removed by admin');
});
test('the Claude key is found under either capitalization',async()=>{
  const { validatorEnabled } = await import('../src/validator.mjs');
  assert.equal(validatorEnabled({anthropic_api_key:'x'}),true);assert.equal(validatorEnabled({ANTHROPIC_API_KEY:'x'}),true);assert.equal(validatorEnabled({}),false);
});
test('knowledge-base answers: matched from the database, typos confirmed, sampled on the answer sheet',async()=>{
  const { clearCache, questionKey } = await import('../src/answer-store.mjs');clearCache();
  const s=service();const{body:game}=await s.call('/api/start',{});const p=puzzleFor(game.date).prompts[0],qk=questionKey(p.text);
  const add=(key,name,pop,tier='deepcut')=>s.env.DB.prepare("INSERT INTO bank_answers(question_key,canonical_key,canonical_name,question_text,tier,source,origin,popularity,created_at,updated_at) VALUES(?,?,?,?,?,'bulk_import','kb:wikidata',?,1,1)").bind(qk,key,name,p.text,tier,pop).run();
  for(let i=0;i<120;i++)await add('kbfiller'+i,'Kb Filler '+i,i);
  await add('quorlandmarkvale','Quorland Markvale',500,'rare');
  await s.env.DB.prepare("INSERT INTO bank_aliases(question_key,alias_key,canonical_key,alias,source,origin,created_at) VALUES(?,?,?,?,'bulk_import','kb:wikidata',1)").bind(qk,'markvale','quorlandmarkvale','Markvale').run();
  await s.env.DB.prepare('INSERT INTO kb_counts(question_key,total) VALUES(?,121)').bind(qk).run();
  const { storedAnswers } = await import('../src/answer-store.mjs');
  assert.equal((await storedAnswers(s.env,qk,{fresh:true})).answers.length,0,'knowledge-base rows stay out of memory');
  let r=await s.call('/api/answer',{runId:game.runId,round:0,answer:'Quorland Markvle'});
  assert.equal(r.body.correction,'Quorland Markvale','a typo gets the confirm step');
  r=await s.call('/api/answer',{runId:game.runId,round:0,answer:'markvale'});
  assert.equal(r.body.result.answer,'Quorland Markvale');assert.equal(r.body.result.score,60);
  for(let i=1;i<7;i++){await s.call('/api/next',{runId:game.runId});await s.call('/api/answer',{runId:game.runId,round:i,answer:'zz',timeout:true});}
  const review=await s.call('/api/review?run='+game.runId);
  const list=review.body.prompts[0].answers.map(a=>a.answer);
  assert.ok(list.includes('Quorland Markvale'));assert.equal(review.body.prompts[0].more,21);
});
test('linked questions share one answer pool',async()=>{
  const { questionKey, LINKED } = await import('../src/answer-store.mjs');
  const texts=new Set(BANK.flat().map(p=>p.text));
  for(const [from,to] of Object.entries(LINKED)){assert.ok(texts.has(from)&&texts.has(to),`${from} / ${to} must both be questions`);assert.equal(questionKey(from),questionKey(to));}
  assert.notEqual(questionKey('Name a residence hall'),questionKey('Name a Penn State club'));
});
test('the thank-you announcement only exists when switched on',()=>{
  assert.doesNotMatch(homePage({}),/announce-dialog/);
  const page=homePage({ANNOUNCEMENT:'on',SITE_URL:'https://example.test',SHARE_URL:'https://nittillion.com'});
  assert.match(page,/id="announce-dialog"/);assert.match(page,/value="https:\/\/nittillion.com"/);assert.match(page,/A QUICK THANK YOU/);assert.match(page,/send it to your friends/);
});

test('a slow answer check pauses the round clock and never makes an on-time answer late',async()=>{
  const { clearCache } = await import('../src/answer-store.mjs');clearCache();
  let reply=null,delay=0;
  const fake={beta:{messages:{parse:async()=>{await new Promise(r=>setTimeout(r,delay));return{stop_reason:'end_turn',parsed_output:reply}}}}};
  const a=service();a.env.ANTHROPIC_CLIENT=fake;a.env.CHECK_PAUSE_MS='50';
  const{body:game}=await a.call('/api/start',{});
  const start=async()=>(await a.env.DB.prepare('SELECT round_start FROM runs WHERE id=?').bind(game.runId).first()).round_start;
  await a.env.DB.prepare('UPDATE runs SET round_start=? WHERE id=?').bind(Date.now()-10000,game.runId).run();
  // A quick "no": the clock keeps running, nothing is handed back.
  reply={is_valid:false,canonical_name:'',rarity_score:0,reason:'Not a match.'};
  const before=await start();
  let r=await a.call('/api/answer',{runId:game.runId,round:0,answer:'quick wrong guess'});
  assert.equal(r.body.rejected,true);assert.equal(r.body.pausedMs,undefined);assert.equal(await start(),before);
  // A slow "no": the time past the threshold is added back to the round.
  delay=300;
  r=await a.call('/api/answer',{runId:game.runId,round:0,answer:'slow wrong guess'});
  assert.equal(r.body.rejected,true);assert.ok(r.body.pausedMs>=200&&r.body.pausedMs<1000,`paused ${r.body.pausedMs}`);
  assert.equal(await start(),before+r.body.pausedMs);assert.equal(r.body.state.roundStart,before+r.body.pausedMs);
  // An answer sent with 100 ms left still counts when the check finishes after the buzzer.
  await a.env.DB.prepare('UPDATE runs SET round_start=? WHERE id=?').bind(Date.now()-25000+100,game.runId).run();
  reply={is_valid:true,canonical_name:'Slow Valid Answer',rarity_score:40,reason:'Correct.'};
  r=await a.call('/api/answer',{runId:game.runId,round:0,answer:'slow valid answer'});
  assert.equal(r.body.result.answer,'Slow Valid Answer');assert.ok(r.body.result.score>0);
});

test('the schedule locks each date and plays new bank days next',async()=>{
  const { nextBankDay } = await import('../src/worker.mjs');
  const played=new Map([['2026-11-28',1],['2026-11-29',2],['2026-11-30',3],['2026-12-01',1]]);
  assert.equal(nextBankDay(played,5),4,'an unplayed day comes first');
  assert.equal(nextBankDay(played,3),2,'then the day played longest ago');
  played.set('2026-12-02',2);assert.equal(nextBankDay(played,3),3);
  // Today is assigned once and stays put even after the bank grows.
  const a=service();
  const {body:t1}=await a.call('/api/today');
  const row=await a.env.DB.prepare('SELECT day FROM schedule WHERE date=?').bind(t1.date).first();
  assert.ok(row?.day>=1);
  await a.env.DB.prepare('UPDATE schedule SET created_at=1 WHERE date=?').bind(t1.date).run();
  const {body:t2}=await a.call('/api/today');
  assert.deepEqual(t2.prompts.map(p=>p.id),t1.prompts.map(p=>p.id));
  assert.equal((await a.env.DB.prepare("SELECT day FROM schedule WHERE date='2026-12-14'").first()).day,1,'what already played is seeded');
});
