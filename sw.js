const CACHE='clockit-v18';
const CDN=['cdn.tailwindcss.com','fonts.googleapis.com','fonts.gstatic.com','www.gstatic.com','cdnjs.cloudflare.com'];
const CORE=['./', './index.html', './manifest.json', './icon.svg', './accounts.js', './export-excel.js', './firebase-config.js', './app-data.js', './unis-data.js', './map-data.js', './geo-data.js', './states-data.js', './uni-map.js', './logo-default.svg','./logo-princeton.png','./logo-ucla.png','./logo-wu-wien.png','./logo-heidelberg.png','./logo-uni-frankfurt.png','./logo-mainz.png','./logo-frankfurt-school.png', './logo-tum.png', './logo-lmu.png', './logo-mannheim.png', './logo-kit.png', './logo-darmstadt.png', './logo-eth.png', './logo-uva.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(CORE)).then(()=>self.skipWaiting()));});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==CACHE).map(x=>caches.delete(x)))).then(()=>self.clients.claim()));});
self.addEventListener('fetch',e=>{
  const r=e.request,u=new URL(r.url);
  if(r.method!=='GET')return;
  if(u.origin!==location.origin&&!CDN.includes(u.hostname))return;
  // Cloud-Sync (Datenbank-API) nie cachen
  if(u.pathname.endsWith('.json')&&u.pathname.includes('/clockit/'))return;
  // Netzwerk zuerst (neue Dateien erscheinen sofort), bei fehlender Verbindung aus dem Cache
  e.respondWith(caches.open(CACHE).then(async c=>{
    try{const res=await fetch(r,{cache:'no-cache'});if(res&&(res.ok||res.type==='opaque'))c.put(r,res.clone());return res;}
    catch(err){const hit=await c.match(r);if(hit)return hit;throw err;}
  }));
});
