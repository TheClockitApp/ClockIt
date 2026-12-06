const CACHE='clockit-v13';
const CDN=['cdn.tailwindcss.com','fonts.googleapis.com','fonts.gstatic.com','www.gstatic.com','cdnjs.cloudflare.com'];
const CORE=['./','./index.html','./manifest.json','./icon.svg','./accounts.js','./export-excel.js','./firebase-config.js','./app-data.js','./map-data.js','./geo-data.js','./states-data.js','./uni-map.js','./logos/universities/eth/logo.png','./logos/universities/uva/logo.png','./logos/default.svg','./logos/universities/tum/logo.png','./logos/universities/lmu/logo.png','./logos/mannheim.svg','./logos/universities/kit/logo.png','./logos/universities/darmstadt/logo.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(CORE)).then(()=>self.skipWaiting()));});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==CACHE).map(x=>caches.delete(x)))).then(()=>self.clients.claim()));});
self.addEventListener('fetch',e=>{
  const r=e.request,u=new URL(r.url);
  if(r.method!=='GET')return;
  if(u.origin!==location.origin&&!CDN.includes(u.hostname))return;
  // Cloud-Sync (Datenbank-API) nie cachen
  if(u.pathname.endsWith('.json')&&u.pathname.includes('/clockit/'))return;
  // Stale-while-revalidate: erst Cache, im Hintergrund aktualisieren
  e.respondWith(caches.open(CACHE).then(async c=>{
    const hit=await c.match(r,{ignoreSearch:false});
    const net=fetch(r).then(res=>{if(res&&(res.ok||res.type==='opaque'))c.put(r,res.clone());return res;}).catch(()=>hit);
    return hit||net;
  }));
});
