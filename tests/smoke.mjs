import { chromium, webkit } from 'playwright';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { once } from 'node:events';
import { execFileSync } from 'node:child_process';

const publishedRevision='79da6b7ed3dea77af3b9d6d8d89176727c183b8c';
const publishedAssets=new Map(['index.html','sw.js'].map(file=>[file,execFileSync('git',['show',publishedRevision+':'+file])]));

const assets=new Map([['index.html','text/html'],['sw.js','text/javascript'],['manifest.webmanifest','application/manifest+json'],...['icon-192.png','icon-512.png','apple-touch-icon.png','icon-maskable-512.png'].map(file=>[file,'image/png'])]);
let legacyWorker=false,servePublished=false;
const server=createServer(async(req,res)=>{
 const url=new URL(req.url,'http://localhost');
 const file=url.pathname.split('/').pop()||'index.html';
 if(file==='index.html'&&url.searchParams.has('slow')){
  setTimeout(()=>res.writeHead(503).end(),9000).unref();
  return;
 }
 if(!assets.has(file)){res.writeHead(404).end();return;}
 try{
  let body=(servePublished&&publishedAssets.get(file))||await readFile(new URL('../'+file,import.meta.url));
  if(file==='sw.js'&&legacyWorker)body=body.toString().replace(/const CACHE='[^']+';/,"const CACHE='ms31-academy-legacy-test';");
  res.writeHead(200,{'Content-Type':assets.get(file),'Cache-Control':'no-store'}).end(body);
 }catch{res.writeHead(500).end();}
});
let browser;
try{
 server.listen(0,'127.0.0.1');
 await once(server,'listening');
 const base='http://127.0.0.1:'+server.address().port+'/ms31-goalie-academy/index.html';
 browser=await (process.env.BROWSER==='webkit'?webkit:chromium).launch({headless:true});
 for(const viewport of [{width:320,height:568},{width:390,height:844},{width:768,height:1024},{width:1280,height:800}]){
  const context=await browser.newContext({viewport,hasTouch:viewport.width<=390,serviceWorkers:'block'});
  const page=await context.newPage();
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.goto(base,{waitUntil:'load'});
  const content=await page.evaluate(()=>{
   const errors=[];
   const voices=rankEnglishVoices([{name:'UK',lang:'en-GB'},{name:'US',lang:'en-US'},{name:'Canada',lang:'en-CA'}]);if(voices.map(v=>v.lang).join(',')!=='en-US,en-CA,en-GB'||speakEnglish(' ')!==false)errors.push('Speech ranking or empty input');
   const weeks=weeklyLearningSummary([{date:'2026-11-29',score:4,count:8},{date:'2026-11-30',score:6,count:8},{date:'2026-12-07',score:8,count:8}],new Date(2026,11,4));
   if(weeks[0].correct!==4||weeks[1].correct!==6||weeks[1].rounds!==1)errors.push('Calendar week boundary');
   const terms=new Set();
   for(const [term,meaning] of vocabulary.basics){if(terms.has(term)||!term.trim()||!meaning.trim())errors.push('Vocabulary: '+term);terms.add(term)}
   for(const pool of [kidsScenarios,scenarios,realisticScenarios,advancedScenarios,u13Round])for(const x of pool){
    if(!x.q?.trim()||!x.why?.trim()||!Array.isArray(x.a)||x.a.length<3||new Set(x.a).size!==x.a.length||!Number.isInteger(x.right)||x.right<0||x.right>=x.a.length)errors.push('Scenario: '+x.q);
   }
   for(let i=0;i<20;i++){mixedStart();const questions=mixedItems.filter(x=>x.type==='Hockey English').map(x=>x.question);if(questions.length!==4||new Set(questions).size!==4)errors.push('Duplicate mission vocabulary')}
   const original=reviewState;
   const now=Date.now();
   try{
    reviewState=Object.fromEntries(vocabulary.basics.map(([term],i)=>[term,{step:4,due:i<4?now-86400000:now+86400000}]));
    mixedStart();
    const actual=mixedItems.filter(x=>x.type==='Hockey English').map(x=>x.term).sort();
    const expected=vocabulary.basics.slice(0,4).map(x=>x[0]).sort();
    if(JSON.stringify(actual)!==JSON.stringify(expected))errors.push('Due vocabulary must be prioritized');
   }finally{reviewState=original;}
   const target=kidsScenarios[0];
   tacticalRecord(target.q,false);
   if(tacticalSelection(kidsScenarios,1)[0]!==target)errors.push('Incorrect tactical question must be prioritized');
   const summary=tacticalSummary();if(!summary.some(g=>g.name==='Grundlagen'&&g.pending===1&&g.attempts===1&&g.correct===0))errors.push('Tactical topic aggregation');
   tacticalRecord(target.q,true);
   if(tacticalPractice.get(target.q).needsReview)errors.push('Correct retry must clear review flag');
   tacticalPractice.clear();localStorage.removeItem(tacticalKey);
   mixedCancel();clearMixedDraft();mixedItems=[];mixedAnswers=[];mixedAt=0;mixedRoundId='';mixedHome();return errors;
  });
  assert.deepEqual(content,[],'Learning content integrity');
  const timing=await page.evaluate(()=>{const n=performance.getEntriesByType('navigation')[0];return {domReady:n.domContentLoadedEventEnd,load:n.loadEventEnd,transfer:n.transferSize}});
  console.log('PERF '+viewport.width+'px '+JSON.stringify(timing));
  assert.deepEqual(await page.locator('#nav > button, #navMore summary').allTextContents(),['🏠 Start','🎮 Lernen','⭐ Fortschritt','Mehr'],'Four main destinations without horizontal menu');
  for(const control of await page.locator('#nav > button, #navMore summary').all()){
   const size=await control.boundingBox();
   assert.ok(size?.height>=44&&size.width>=44,'Primary navigation meets 44×44 touch target');
  }
  const activate=locator=>viewport.width<=390?locator.tap():locator.click();
  for(const tab of ['training','mental','parents','skills','recovery']){
   await activate(page.locator('#navMore summary'));
   await activate(page.locator('[data-tab="'+tab+'"]'));
   assert.equal(await page.locator('main section#'+tab).isVisible(),true,'Secondary section reachable');
   assert.equal(await page.locator('#navMore').getAttribute('open'),null,'Menu closes after navigation');
   const overflow=await page.evaluate(()=>({width:innerWidth,scroll:document.documentElement.scrollWidth,offenders:[...document.querySelectorAll('body *')].filter(e=>e.getBoundingClientRect().right>innerWidth+1 || (e.clientWidth>0 && e.scrollWidth>e.clientWidth+2 && getComputedStyle(e).overflowX==='visible')).slice(0,12).map(e=>({tag:e.tagName,id:e.id,width:Math.round(e.getBoundingClientRect().width)}))}));
   assert.ok(overflow.scroll<=overflow.width,'No horizontal overflow in '+tab+' '+JSON.stringify(overflow));
  }
  await page.locator('#navMore summary').click();
  await page.locator('[data-tab="parents"]').click();
  assert.equal(await page.locator('#parents h2').innerText(),'Einstellungen');
  assert.equal(await page.locator('#videoFile').count(),0,'Trainer video controls removed');
  assert.equal(await page.locator('#coachSave').count(),0,'Trainer coaching controls removed');
  assert.equal(await page.locator('#backup').isVisible(),true,'Backup remains accessible');
  await page.locator('[data-tab="start"]').click();
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'No horizontal page overflow on start');
  const savedBeforeNav=await page.evaluate(()=>JSON.stringify({...localStorage}));
  await activate(page.locator('[data-open-learning="iq"]'));
  assert.equal(await page.locator('#u13Start').isVisible(),true,'Goalie IQ in one tap from Start');
  assert.equal(await page.locator('#learningPicker').isVisible(),false,'Hide the picker while training');
  assert.equal(await page.locator('[data-learning-panel="rink"]').isVisible(),false,'Only the chosen activity is visible');
  assert.equal(await page.locator('[data-tab="english"]').getAttribute('aria-current'),'page','Direct links mark Lernen as current');
  await activate(page.locator('#learningOverview'));
  assert.equal(await page.locator('#learningPickerTitle').evaluate(el=>el===document.activeElement),true,'Back returns focus to the picker');
  await activate(page.locator('[data-tab="start"]'));
  await activate(page.locator('[data-open-learning="english"]'));
  assert.equal(await page.locator('#englishQuick').isVisible(),true,'English in one tap from Start');
  await activate(page.locator('[data-english-jump="listeningPanel"]'));
  assert.equal(await page.locator('#listeningPanel').evaluate(el=>el===document.activeElement),true,'Listening is directly reachable');
  await activate(page.locator('[data-english-jump="flashPanel"]'));
  assert.equal(await page.locator('#flashPanel').evaluate(el=>el===document.activeElement),true,'Flashcards are directly reachable');
  await activate(page.locator('[data-tab="start"]'));
  await activate(page.locator('#start [data-go="training"]'));
  assert.equal(await page.locator('#techTopic').isVisible(),true,'Training in one tap from Start');
  assert.equal(await page.evaluate(()=>JSON.stringify({...localStorage})),savedBeforeNav,'Navigation does not rewrite saved learning data');
  await activate(page.locator('[data-tab="start"]'));
  await activate(page.locator('#dailyMissionLaunch'));
  const question=await page.locator('#mixedMissionArea').innerText();
  assert.equal(await page.locator('#mixedMissionStart').isVisible(),false,'An ongoing mission has no accidental restart button');
  await activate(page.locator('[data-tab="start"]'));
  assert.match(await page.locator('#dailyMissionLaunch').innerText(),/fortsetzen/);
  await activate(page.locator('#dailyMissionLaunch'));
  assert.equal(await page.locator('#mixedMissionArea').innerText(),question,'Returning resumes the same question and answer order');

  for(let n=0;n<8;n++){
   const choices=await page.locator('#mixedMissionArea .scenarioChoice').allTextContents();
   const type=await page.locator('#mixedMissionArea h4').innerText();
   assert.ok(type.includes('Hockey English')?choices.length===4:[3,4].includes(choices.length),'Unexpected mission answer count: '+type);
   assert.equal(new Set(choices.map(x=>x.trim())).size,choices.length,'Duplicate mission answers');
   assert.ok(choices.every(x=>x.trim()),'Empty mission answer');
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'No horizontal overflow in mission');
   await page.locator('#mixedMissionArea .scenarioChoice').first().evaluate(b=>{b.click();b.click()});
   if(n===0&&viewport.width===390){
    const answered=await page.locator('#mixedMissionArea').innerText();
    const saved=await page.evaluate(()=>JSON.stringify(Object.entries(localStorage).sort()));
    await page.reload();
    assert.match(await page.locator('#dailyMissionLaunch').innerText(),/fortsetzen/);
    await activate(page.locator('#dailyMissionLaunch'));
    assert.equal(await page.locator('#mixedMissionArea').innerText(),answered,'Reload preserves the selected answer, feedback and order');
    assert.equal(await page.evaluate(()=>JSON.stringify(Object.entries(localStorage).sort())),saved,'Restoring a draft does not replay review scoring');
    assert.equal(await page.locator('#mixedMissionArea .scenarioChoice:disabled').count(),choices.length);
   }
   await page.waitForTimeout(120);
   const next=page.locator('#mixedMissionArea button.primary').last();
   await next.evaluate(b=>{b.click();b.click()});
  }
  await assert.doesNotReject(()=>page.locator('#mixedMissionArea').getByText(/Mission geschafft: /).waitFor());
  assert.equal(await page.evaluate(()=>localStorage.getItem(mixedDraftKey)),null,'Finished mission clears the local draft');
  assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem(mixedHistoryKey)).length),1,'A resumed mission is scored only once');
  if(viewport.width===390){
   const practice=await browser.newContext({viewport,hasTouch:true,serviceWorkers:'block'});
   try{
    const learner=await practice.newPage();
    await learner.goto(base);
    await learner.locator('[data-open-learning="iq"]').tap();
    await learner.locator('#u13Start').tap();
    const seen=new Set();
    for(let i=0;i<3;i++){
     await learner.waitForFunction(n=>document.querySelector('#scenarioArea h3')?.textContent.startsWith('Situation '+n+'/3'),i+1);
     const round=learner.locator('#scenarioArea');
     const prompt=(await round.locator('h3').innerText()).split(': ').slice(1).join(': ');
     seen.add(prompt);
     const answer=await learner.evaluate(text=>{const scene=u13Round.find(q=>q.q===text);return scene.a[scene.right]},prompt);
     await round.getByRole('button',{name:answer,exact:true}).tap();
     assert.match(await round.innerText(),/Richtig\./);
     await round.locator('button.primary').tap();
    }
    assert.equal(seen.size,3,'Three distinct U13 scenarios');
    assert.match(await learner.locator('#scenarioArea').innerText(),/3 von 3 richtig/);
    await learner.locator('[data-tab="start"]').tap();
    await learner.locator('[data-open-learning="english"]').tap();
    await learner.evaluate(()=>{
     if(!('speechSynthesis' in window))Object.defineProperty(window,'speechSynthesis',{value:{}});
     if(!('SpeechSynthesisUtterance' in window))Object.defineProperty(window,'SpeechSynthesisUtterance',{value:class{}});
     window.spokenForTest=[];
     speakEnglish=(phrase,rate)=>window.spokenForTest.push({phrase,rate});
    });
    await learner.locator('#listenSpeed').selectOption('0.8');
    await learner.locator('#matchEnglishStart').tap();
    assert.equal(await learner.locator('#listenDifficulty').inputValue(),'game-calls');
    assert.match(await learner.locator('#listenArea h3').innerText(),/Kommando 1\/5/);
    await learner.locator('#listenReplay').tap();
    const heard=await learner.evaluate(()=>window.spokenForTest);
    assert.deepEqual(heard,[heard[0],heard[0]],'Replay dispatches the same phrase and rate');
    assert.equal(heard[0].rate,0.8);
    assert.equal(await learner.evaluate(phrase=>gameCalls.some(([term])=>term===phrase),heard[0].phrase),true);
    const activity=await learner.evaluate(()=>localStorage.getItem('ms31_activity_history_v1'));
    await learner.evaluate(()=>localStorage.setItem(mixedDraftKey,JSON.stringify({id:'ms31-invalid-test-id',at:7,items:[],answers:[]})));
    await learner.reload();
    assert.match(await learner.locator('#dailyMissionLaunch').innerText(),/starten/,'A malformed draft does not block a fresh mission');
    assert.equal(await learner.evaluate(()=>localStorage.getItem('ms31_activity_history_v1')),activity,'Discarding a malformed draft preserves saved activity');
   }finally{await practice.close();}
   console.log('PASS: U13 round, persistent mission draft and English game-call playback control');
  }
  await page.getByRole('button',{name:/Meinen Lernfortschritt ansehen/}).click();
  assert.match(await page.locator('#missionProgressSummary').innerText(),/1 abgeschlossene Mission/);
  assert.match(await page.locator('#learningDashboard').innerText(),/Tagesmissionen/);
  // Wortschatztest mit fünf Fragen: Abschluss, Speicherung, erneutes Laden
  await page.locator('[data-tab="english"]').click();
  await page.locator('[data-learning="quiz"]').click();
  await page.locator('#quizLength').selectOption('5');
  await page.locator('#quizStart').click();
  for(let n=0;n<5;n++){
   await page.locator('#quizArea .scenarioChoice').first().click();
   await page.locator('#quizArea button.primary').last().click();
  }
  assert.match(await page.locator('#quizArea').innerText(),/von 5 richtig/);
  await page.locator('[data-tab="progress"]').click();
  assert.match(await page.locator('#learningDashboard').innerText(),/1 Wortschatz-Tests/);
  // Situationsrunde: Ergebnis muss nach Abschluss in Statistik erscheinen
  await page.locator('[data-tab="english"]').click();
  await page.locator('[data-learning="quiz"]').click();
  await page.locator('#scenarioTopic').selectOption('kids');
  await page.locator('#scenarioStart').click();
  for(let n=0;n<3;n++){
   await page.locator('#scenarioArea button:not(.primary)').first().evaluate(b=>{b.click();b.click()});
   await page.locator('#scenarioArea button.primary').last().evaluate(b=>{b.click();b.click()});
  }
  await page.locator('[data-tab="progress"]').click();
  assert.match(await page.locator('#learningDashboard').innerText(),/Situationsverständnis/);
  assert.match(await page.locator('#learningDashboard').innerText(),/1 abgeschlossene Runden/);
  await page.reload();
  await page.locator('[data-tab="progress"]').click();
  assert.match(await page.locator('#missionProgressSummary').innerText(),/1 abgeschlossene Mission/,'Mission must survive reload');
  await page.locator('#statsArea').selectOption('vocab');
  assert.match(await page.locator('#learningDashboard').innerText(),/Hockey-Tests/);
  await page.locator('#statsArea').selectOption('rink');
  assert.match(await page.locator('#learningDashboard').innerText(),/Expertenmodus/);
  await page.locator('#statsArea').selectOption('skills');
  assert.match(await page.locator('#learningDashboard').innerText(),/Torwartkompetenzen/);
  assert.deepEqual(errors,[],'No uncaught JavaScript errors');
  // Advanced listening review must survive reload and a real backup round trip.
  await page.evaluate(()=>localStorage.setItem('ms31_reviews_v1',JSON.stringify({'Seal the post!':{step:2,due:Date.now()+86400000}})));
  await page.evaluate(()=>tacticalRecord(kidsScenarios[0].q,false));
  await page.reload();
  assert.equal(await page.evaluate(()=>tacticalPractice.get(kidsScenarios[0].q)?.needsReview),true,'Tactical review survives reload');
  await page.locator('[data-tab="progress"]').click();
  await page.locator('#statsArea').selectOption('all');
  assert.match(await page.locator('#learningDashboard').innerText(),/Tagesmissionen im Wochenvergleich/);
  assert.match(await page.locator('#learningDashboard').innerText(),/Fokus:/);
  await page.getByRole('button',{name:'Jetzt Tagesmission üben',exact:true}).click();
  assert.ok(await page.locator('#mixedMissionArea .scenarioChoice').count()>=3,'Recommendation opens a playable mission');
  const review=await page.evaluate(()=>JSON.parse(localStorage.getItem('ms31_reviews_v1'))['Seal the post!']);
  assert.equal(review.step,2);
  page.on('dialog',d=>d.accept());
  const downloadPromise=page.waitForEvent('download');
  await page.evaluate(()=>document.getElementById('backup').click());
  const download=await downloadPromise;
  const path=await download.path();
  const backup=JSON.parse(await (await import('node:fs/promises')).readFile(path,'utf8'));
  assert.equal(backup.reviews['Seal the post!'].step,2,'Advanced review exported after reload');
  assert.equal(backup.version,16);assert.ok(backup.tacticalPractice.some(([,v])=>v.needsReview),'Tactical review exported');
  if(viewport.width===390){
   const fresh=await browser.newContext({viewport,serviceWorkers:'block'});
   try{
    const restored=await fresh.newPage();
    restored.on('dialog',dialog=>dialog.accept());
    await restored.goto(base);
    assert.equal(await restored.evaluate(()=>localStorage.getItem('ms31_reviews_v1')),null,'Restore uses a clean browser profile');
    await restored.locator('#restore').setInputFiles(path);
    await restored.waitForFunction(()=>document.body.innerText.includes('Datensicherung wiederhergestellt.'));
    await restored.reload();
    assert.deepEqual(await restored.evaluate(()=>JSON.parse(localStorage.getItem('ms31_reviews_v1'))),backup.reviews);
    assert.deepEqual(await restored.evaluate(()=>JSON.parse(localStorage.getItem('ms31_tactical_practice_v1'))),backup.tacticalPractice);
   }finally{await fresh.close();}
   console.log('PASS: exported backup restored in a fresh browser profile');
  }
  await page.locator('#restore').setInputFiles(path);
  await page.waitForFunction(()=>document.body.innerText.includes('Datensicherung wiederhergestellt.'));
  assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('ms31_reviews_v1'))['Seal the post!'].step),2);
  const before=await page.evaluate(()=>JSON.stringify(Object.entries(localStorage).sort()));
  await page.locator('#restore').setInputFiles({name:'invalid.json',mimeType:'application/json',buffer:Buffer.from('{broken')});
  await page.waitForFunction(()=>document.body.innerText.includes('Import fehlgeschlagen:'));
  assert.equal(await page.evaluate(()=>JSON.stringify(Object.entries(localStorage).sort())),before,'Malformed import must not change storage');
  await page.locator('#restore').setInputFiles({name:'invalid-record.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify({...backup,tasks:[999]}))});
  await page.waitForFunction(()=>document.getElementById('restore').value==='');
  assert.equal(await page.evaluate(()=>JSON.stringify(Object.entries(localStorage).sort())),before,'Invalid records must not change storage');
  await page.locator('#restore').setInputFiles({name:'invalid-tactical.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify({...backup,tacticalPractice:[[backup.tacticalPractice[0][0],{attempts:1,correct:2,needsReview:true}]]}))});
  await page.waitForFunction(()=>document.getElementById('restore').value==='');
  assert.equal(await page.evaluate(()=>JSON.stringify(Object.entries(localStorage).sort())),before,'Invalid tactical records must not change storage');
  assert.equal(await page.evaluate(()=>tacticalPractice.get(kidsScenarios[0].q)?.needsReview),true,'Tactical review restored');
  await page.locator('#restore').setInputFiles({name:'legacy-v3.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify({format:'ms31-backup',version:3,tasks:[1],entries:[],known:[],checks:[]}))});
  await page.waitForFunction(()=>document.getElementById('restore').value==='');
  const migrated=await page.evaluate(()=>Object.fromEntries(Object.entries(localStorage)));
  const expected=Object.fromEntries(JSON.parse(before));
  assert.equal(migrated.ms31_tasks_v1,'[1]','Legacy backup restores supplied fields');
  for(const key of Object.keys(expected).filter(key=>!['ms31_tasks_v1','ms31_entries_v1','ms31_vocab_known_v1','ms31_checks_v1'].includes(key))){
   assert.equal(migrated[key],expected[key],'Legacy backup preserves '+key);
  }
  assert.deepEqual(errors,[],'No errors after backup restore');
  console.log('PASS: duplicate clicks, invalid imports, backup preservation');
  await context.close();
  console.log('PASS: '+viewport.width+'px mission, vocabulary quiz, scenario, persistence, dashboard filters, no runtime errors');
 }
 for(const update of ['current-page','published-open-tab','published-reopened']){
 legacyWorker=update==='current-page';
 servePublished=!legacyWorker;
 const legacyCache=legacyWorker?'ms31-academy-legacy-test':'ms31-academy-v14-8-rc1';
 const offline=await browser.newContext({serviceWorkers:'allow'});
 const offlinePage=await offline.newPage();
 await offlinePage.goto(base);
 assert.ok(await offlinePage.evaluate(()=> 'serviceWorker' in navigator),'Service workers required for PWA regression');
 {
  await offlinePage.waitForFunction(()=>!!navigator.serviceWorker.controller,{},{timeout:20000});
  const manifest=await offlinePage.evaluate(async()=>{const link=document.querySelector('link[rel="manifest"]');const url=new URL(link.href);const m=await (await fetch(url)).json();const assets=await Promise.all(m.icons.map(async i=>(await fetch(new URL(i.src,url))).ok));return {display:m.display,start:new URL(m.start_url,url).href,scope:new URL(m.scope,url).href,assets};});
  assert.equal(manifest.display,'standalone');assert.equal(manifest.start,base);assert.ok(manifest.start.startsWith(manifest.scope));assert.ok(manifest.assets.every(Boolean),'Manifest icons accessible');
  const saved=await offlinePage.evaluate(async(legacyCache)=>{
   if(!(await caches.keys()).includes(legacyCache))throw new Error('Legacy worker did not populate its cache');
   await caches.open('unrelated-app-test');
   localStorage.setItem('ms31_reviews_v1',JSON.stringify({'Seal the post!':{step:2,due:Date.now()+86400000}}));
   tacticalRecord(kidsScenarios[0].q,false);
   return JSON.stringify(Object.entries(localStorage).sort());
  },legacyCache);
  legacyWorker=servePublished=false;
  await offlinePage.evaluate(async()=>{
   const controller=navigator.serviceWorker.controller;
   const changed=new Promise(resolve=>navigator.serviceWorker.addEventListener('controllerchange',()=>resolve(true),{once:true}));
   await (await navigator.serviceWorker.ready).update();
   if(navigator.serviceWorker.controller===controller&&!(await Promise.race([changed,new Promise(resolve=>setTimeout(resolve,15000,false))])))throw new Error('Updated worker did not take control');
  });
  const cacheNames=await offlinePage.evaluate(async(legacyCache)=>{
   const deadline=Date.now()+15000;
   do{
    const names=await caches.keys();
    if(!names.includes(legacyCache))return names;
    await new Promise(resolve=>setTimeout(resolve,50));
   }while(Date.now()<deadline);
   throw new Error('Legacy cache survived worker takeover');
  },legacyCache);
  assert.ok(cacheNames.includes('unrelated-app-test')&&cacheNames.some(k=>k.startsWith('ms31-academy-')),'Unrelated and current caches retained: '+cacheNames.join(', '));
  assert.equal(await offlinePage.evaluate(()=>JSON.stringify(Object.entries(localStorage).sort())),saved,'Worker replacement preserves learning data');
  await offlinePage.waitForFunction(()=>!!navigator.serviceWorker.controller,{},{timeout:20000});
  if(update==='published-reopened')await offlinePage.reload({waitUntil:'load'});
  await Promise.all([
   offlinePage.waitForURL(url=>url.searchParams.has('ms31'),{waitUntil:'load'}),
   offlinePage.locator('#ms31Update').click()
  ]);
  if(update!=='published-open-tab')assert.deepEqual((await offlinePage.evaluate(()=>caches.keys())).sort(),cacheNames.sort(),'Manual refresh does not delete the offline cache');
  // The legacy HTML unregisters the worker and deletes its caches; its online
  // replacement must finish installing before promising offline availability.
  if(update==='published-open-tab'&&process.env.MS31_INTERRUPT_LEGACY_UPDATE!=='1'){
   await offlinePage.waitForFunction(async keys=>{
    if(navigator.serviceWorker.controller?.state!=='activated')return false;
    const scope=(await navigator.serviceWorker.getRegistration())?.scope;
    if(!scope)return false;
    const cacheName=keys.find(key=>key.startsWith('ms31-academy-'));
    const manifest=await caches.match(new URL('manifest.webmanifest',scope),{cacheName});
    if(!manifest)return false;
    const {icons}=await manifest.json();
    const files=['index.html','apple-touch-icon.png',...icons.map(icon=>icon.src)];
    return (await Promise.all(files.map(file=>caches.match(new URL(file,scope),{cacheName})))).every(Boolean);
   },cacheNames,{timeout:20000});
  }
  if(update==='current-page'){
   const slowPage=await offline.newPage();
   try{
    await slowPage.goto(base+'?slow=1',{waitUntil:'domcontentloaded',timeout:6500});
    assert.ok(await slowPage.locator('#dailyMissionLaunch').isVisible(),'A stalled network serves the cached app');
    assert.equal(await slowPage.evaluate(()=>JSON.stringify(Object.entries(localStorage).sort())),saved);
   }finally{await slowPage.close();}
   console.log('PASS: cached launch on a stalled connection');
  }
  await offline.setOffline(true);
  await offlinePage.close();
  const coldPage=await offline.newPage();
  await coldPage.goto(base,{waitUntil:'load'});
  assert.equal(await coldPage.evaluate(()=>JSON.stringify(Object.entries(localStorage).sort())),saved,'Offline reopen preserves learning data');
  assert.equal(await coldPage.locator('#dailyMissionLaunch').isVisible(),true,'Offline start');
  await coldPage.locator('#dailyMissionLaunch').click();
  assert.ok(await coldPage.locator('#mixedMissionArea .scenarioChoice').count()>=3,'Offline quiz usable');
  console.log('PASS: offline launch and quiz after '+update);
 }
 await offline.close();
 }
}finally{await browser?.close();server.close()}
