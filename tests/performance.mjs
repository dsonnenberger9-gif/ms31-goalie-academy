import { chromium, webkit } from 'playwright';
import { spawn } from 'node:child_process';
import { stat } from 'node:fs/promises';
const server=spawn('python3',['-m','http.server','8766','--bind','127.0.0.1'],{stdio:'ignore'});
let browser;
const median=a=>a.sort((x,y)=>x-y)[Math.floor(a.length/2)];
try{
 await new Promise(r=>setTimeout(r,1200));
 browser=await (process.env.BROWSER==='webkit'?webkit:chromium).launch();
 for(const viewport of [{width:390,height:844},{width:768,height:1024}]){
  const samples={baseline:[],optimized:[]};
  for(let i=0;i<7;i++){
   for(const name of (i%2?['optimized','baseline']:['baseline','optimized'])){
    const context=await browser.newContext({viewport,serviceWorkers:'block'});
    try{
     const page=await context.newPage();
     await page.goto('http://127.0.0.1:8766/'+(name==='baseline'?'baseline.html':'index.html'),{waitUntil:'load'});
     const sample=await page.evaluate(()=>{const n=performance.getEntriesByType('navigation')[0];return {dom:n.domContentLoadedEventEnd,load:n.loadEventEnd}});
     samples[name].push(sample);
    }finally{await context.close()}
   }
  }
  for(const name of Object.keys(samples))console.log('BENCHMARK '+JSON.stringify({browser:process.env.BROWSER,viewport:viewport.width,version:name,samples:samples[name].length,domMedianMs:median(samples[name].map(x=>x.dom)),loadMedianMs:median(samples[name].map(x=>x.load)),htmlBytes:(await stat(name==='baseline'?'baseline.html':'index.html')).size}));
 }
}finally{await browser?.close();server.kill()}
