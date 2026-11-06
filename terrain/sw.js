// Terrain : garde l'application disponible hors ligne. Changer VERSION à chaque mise à jour.
const VERSION='terrain-v12';
const FILES=['./','index.html','style.css','data.js','app.js', 'besoins.js', 'prospects.js', 'sauvegarde.js','communes.js','lib/html2canvas.min.js','lib/jspdf.umd.min.js','manifest.webmanifest','icon-180.png','icon-192.png','icon-512.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(VERSION).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting()));});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith('terrain-')&&k!==VERSION).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));});
self.addEventListener('fetch',e=>{
  const r=e.request; if(r.method!=='GET')return;
  const url=new URL(r.url); if(url.origin!==location.origin)return;
  // réseau d'abord (pour recevoir les mises à jour), sinon copie hors ligne
  // cache:'no-cache' : redemande toujours la dernière version au site, sinon le téléphone garde l'ancienne ~10 min
  e.respondWith(fetch(r.url,{cache:'no-cache',credentials:'same-origin'}).then(res=>{if(res.ok){const c=res.clone();caches.open(VERSION).then(x=>x.put(r,c));}return res;}).catch(()=>caches.match(r,{ignoreSearch:true}).then(m=>m||caches.match('index.html'))));
});
