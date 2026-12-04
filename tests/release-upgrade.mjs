import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {once} from 'node:events';
import {execFileSync} from 'node:child_process';
import assert from 'node:assert/strict';
import {chromium,webkit} from 'playwright';

const liveCommit='2b49110646fa97dbdedf75fe5398bc6fdc3c5484';
const knownLiveCache='ms31-academy-v14-7-startup-fix';
const files={'index.html':'text/html','sw.js':'text/javascript','manifest.webmanifest':'application/manifest+json','icon-192.png':'image/png','icon-512.png':'image/png','apple-touch-icon.png':'image/png','icon-maskable-512.png':'image/png'};
const previous=Object.fromEntries(Object.keys(files).map(file=>[file,execFileSync('git',['show',liveCommit+':'+file])]));
const shipped=Object.fromEntries(await Promise.all(Object.keys(files).map(async file=>[file,await readFile(new URL('../'+file,import.meta.url))])));
const cache=shipped['sw.js'].toString().match(/const CACHE='([^']+)'/)?.[1];
assert.ok(cache&&cache!==knownLiveCache,'Release must have a new cache name');
let served=previous;
const server=createServer((req,res)=>{
 const file=new URL(req.url,'http://127.0.0.1').pathname.split('/').pop()||'index.html';
 if(!Object.hasOwn(files,file)){res.writeHead(404).end();return;}
 res.writeHead(200,{'Content-Type':files[file],'Cache-Control':'no-store'}).end(served[file]);
});
server.listen(0,'127.0.0.1');
await once(server,'listening');
const root='http://127.0.0.1:'+server.address().port+'/ms31-goalie-academy/';
const app=root+'index.html';
const engine=process.env.BROWSER==='webkit'?webkit:chromium;
let browser;
try{
 browser=await engine.launch();
 const context=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,serviceWorkers:'allow'});
 const page=await context.newPage();
 await page.goto(app);
 await page.waitForFunction(()=>navigator.serviceWorker.controller?.state==='activated');
 assert.ok(await page.evaluate(async key=>(await caches.keys()).includes(key),knownLiveCache));
 const seed=await page.evaluate(async()=>{
  await caches.open('not-ms31');
  localStorage.setItem('ms31_tasks_v1','[0,2]');
  localStorage.setItem('ms31_reviews_v1',JSON.stringify({'Seal the post!':{step:2,due:Date.now()+86400000}}));
  localStorage.setItem('ms31_mixed_history_v1',JSON.stringify([{date:'2026-12-03',score:6,count:8,english:3,goalie:3}]));
  return JSON.stringify(Object.entries(localStorage).sort());
 });
 served=shipped;
 // Reopen online once; do not use the legacy cache-reset button.
 // Cache population happens during installation, before this worker can control
 // a page. Wait for takeover before simulating a normal online reopen.
 await page.evaluate(async()=>{
  const worker=navigator.serviceWorker;
  const previous=worker.controller;
  const reg=await worker.ready;
  await reg.update();
  const limit=Date.now()+15000;
  while(worker.controller===previous||worker.controller?.state!=='activated'){
   if(Date.now()>limit)throw Error('Release worker did not take control');
   await new Promise(resolve=>setTimeout(resolve,50));
  }
 });
 await page.waitForFunction(async ({previous,key})=>{
  const names=await caches.keys();
  if(!names.includes('not-ms31')||names.includes(previous))return false;
  const url=new URL('index.html',location.href);
  return !!(await caches.match(url,{cacheName:key}));
 },{previous:knownLiveCache,key:cache},{polling:100});
 await page.close();
 const reopened=await context.newPage();
 await reopened.goto(app,{waitUntil:'load'});
 assert.match(await reopened.locator('body').innerText(),/Version 14\.9/);
 await reopened.waitForFunction(()=>navigator.serviceWorker.controller?.state==='activated',null,{polling:100});
 assert.equal(await reopened.evaluate(()=>JSON.stringify(Object.entries(localStorage).sort())),seed,'Upgrade preserves previous progress');
 await reopened.locator('#dailyMissionLaunch').tap();
 await reopened.locator('#mixedMissionArea .scenarioChoice').first().tap();
 const draft=await reopened.locator('#mixedMissionArea').innerText();
 await context.setOffline(true);
 await reopened.close();
 const cold=await context.newPage();
 await cold.goto(app);
 assert.match(await cold.locator('#dailyMissionLaunch').innerText(),/fortsetzen/);
 await cold.locator('#dailyMissionLaunch').tap();
 assert.equal(await cold.locator('#mixedMissionArea').innerText(),draft);
 assert.equal(await cold.evaluate(()=>JSON.parse(localStorage.getItem('ms31_mixed_history_v1')).length),1);
 console.log('PASS '+engine.name()+': live 14.7 → 14.9; saved progress and offline mission resume');
}finally{await browser?.close();server.close();}
