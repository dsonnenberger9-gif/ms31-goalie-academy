const CACHE='ms31-academy-v14-8-rc2';
const FILES=['./index.html','./manifest.webmanifest','./icon-192.png','./icon-512.png','./apple-touch-icon.png','./icon-maskable-512.png'];
const ASSETS=FILES.map(file=>new URL(file,self.registration.scope).href);
const SHELL=ASSETS[0];
const ROOT=self.registration.scope;
self.addEventListener('install',event=>{
 event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(ASSETS.map(url=>new Request(url,{cache:'reload'})))).then(()=>self.skipWaiting()));
});
self.addEventListener('activate',event=>{
 event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('ms31-academy-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));
});
self.addEventListener('fetch',event=>{
 const req=event.request;
 if(req.method!=='GET'||new URL(req.url).origin!==self.location.origin)return;
 if(req.mode==='navigate'&&[SHELL,ROOT].includes(req.url.split(/[?#]/,1)[0])){
  event.respondWith((async()=>{
   try{
    const response=await fetch(req);
    return response.ok?response:(await caches.match(SHELL,{cacheName:CACHE}))||response;
   }catch(e){
    return (await caches.match(SHELL,{cacheName:CACHE}))||Response.error();
   }
  })());
  return;
 }
 if(ASSETS.includes(req.url))event.respondWith(caches.match(req,{cacheName:CACHE}).then(cached=>cached||fetch(req)));
});
