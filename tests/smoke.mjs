import { chromium, webkit } from 'playwright';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';

const server=spawn('python3',['-m','http.server','8765','--bind','127.0.0.1'],{stdio:'ignore'});
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const base='http://127.0.0.1:8765/index.html';
let browser;
try{
 await wait(1200);
 browser=await (process.env.BROWSER==='webkit'?webkit:chromium).launch({headless:true});
 for(const viewport of [{width:320,height:568},{width:390,height:844},{width:768,height:1024},{width:1280,height:800}]){
  const context=await browser.newContext({viewport,serviceWorkers:'block'});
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
   for(const pool of [kidsScenarios,scenarios,realisticScenarios,advancedScenarios])for(const x of pool){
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
   mixedCancel();return errors;
  });
  assert.deepEqual(content,[],'Learning content integrity');
  const timing=await page.evaluate(()=>{const n=performance.getEntriesByType('navigation')[0];return {domReady:n.domContentLoadedEventEnd,load:n.loadEventEnd,transfer:n.transferSize}});
  console.log('PERF '+viewport.width+'px '+JSON.stringify(timing));
  assert.equal(await page.locator('#nav > button').count(),4,'Four primary navigation buttons');
  for(const tab of ['mental','parents','skills','recovery']){
   await page.locator('#navMore summary').click();
   await page.locator('[data-tab="'+tab+'"]').click();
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
  await page.locator('#dailyMissionLaunch').click();

  for(let n=0;n<8;n++){
   const choices=await page.locator('#mixedMissionArea .scenarioChoice').allTextContents();
   const type=await page.locator('#mixedMissionArea h4').innerText();
   assert.ok(type.includes('Hockey English')?choices.length===4:[3,4].includes(choices.length),'Unexpected mission answer count: '+type);
   assert.equal(new Set(choices.map(x=>x.trim())).size,choices.length,'Duplicate mission answers');
   assert.ok(choices.every(x=>x.trim()),'Empty mission answer');
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'No horizontal overflow in mission');
   await page.locator('#mixedMissionArea .scenarioChoice').first().evaluate(b=>{b.click();b.click()});
   await page.waitForTimeout(120);
   const next=page.locator('#mixedMissionArea button.primary').last();
   await next.evaluate(b=>{b.click();b.click()});
  }
  await assert.doesNotReject(()=>page.locator('#mixedMissionArea').getByText(/Mission geschafft: /).waitFor());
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
  assert.deepEqual(errors,[],'No errors after backup restore');
  console.log('PASS: duplicate clicks, invalid imports, backup preservation');
  await context.close();
  console.log('PASS: '+viewport.width+'px mission, vocabulary quiz, scenario, persistence, dashboard filters, no runtime errors');
 }
 const offline=await browser.newContext({serviceWorkers:'allow'});
 const offlinePage=await offline.newPage();
 await offlinePage.goto(base);
 if(await offlinePage.evaluate(()=> 'serviceWorker' in navigator)){
  await offlinePage.waitForFunction(()=>!!navigator.serviceWorker.controller,{},{timeout:20000});
  const manifest=await offlinePage.evaluate(async()=>{const link=document.querySelector('link[rel="manifest"]');const url=new URL(link.href);const m=await (await fetch(url)).json();const assets=await Promise.all(m.icons.map(async i=>(await fetch(new URL(i.src,url))).ok));return {display:m.display,start:new URL(m.start_url,url).href,scope:new URL(m.scope,url).href,assets};});
  assert.equal(manifest.display,'standalone');assert.equal(manifest.start,base);assert.ok(manifest.start.startsWith(manifest.scope));assert.ok(manifest.assets.every(Boolean),'Manifest icons accessible');
  await offlinePage.evaluate(()=>{localStorage.setItem('ms31_reviews_v1',JSON.stringify({'Seal the post!':{step:2,due:Date.now()+86400000}}));return caches.open('ms31-academy-legacy-test');});
  // Simulate an old cache and verify the current worker's activation cleanup.
  await offlinePage.evaluate(async()=>{const registration=await navigator.serviceWorker.ready;await registration.unregister();});
  await offlinePage.reload();
  await offlinePage.waitForFunction(async()=>{const r=await navigator.serviceWorker.getRegistration();return !!r?.active&&!(await caches.keys()).includes('ms31-academy-legacy-test');},{},{timeout:20000});
  assert.equal(await offlinePage.evaluate(()=>JSON.parse(localStorage.getItem('ms31_reviews_v1'))['Seal the post!'].step),2,'Worker replacement preserves learning data');
  await offlinePage.waitForFunction(()=>!!navigator.serviceWorker.controller,{},{timeout:20000});
  await offline.setOffline(true);
  await offlinePage.reload({waitUntil:'load'});
  assert.equal(await offlinePage.locator('#dailyMissionLaunch').isVisible(),true,'Offline start');
  await offlinePage.locator('#dailyMissionLaunch').click();
  assert.ok(await offlinePage.locator('#mixedMissionArea .scenarioChoice').count()>=3,'Offline quiz usable');
  console.log('PASS: offline launch and quiz');
 }else{console.log('SKIP: service workers unavailable in this browser environment');}
 await offline.close();
}finally{await browser?.close();server.kill()}
