const C='docket-v10';
const FILES=['./','index.html','styles.css','store.js','logic.js','forms.js','actions.js','views.js','clock.js','app.js','files.js','updates.js','manifest.webmanifest','icon-192.png','icon-512.png','apple-touch-icon.png'];
self.addEventListener('install',e=>e.waitUntil(caches.open(C).then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>/^(docket|taskmaster)-/.test(n)&&n!==C).map(n=>caches.delete(n)))).then(()=>self.clients.claim())));
// Network first so updates show up; cached copy when offline
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET')return;
  e.respondWith(fetch(e.request,new URL(e.request.url).origin===location.origin?{cache:'no-cache'}:{}).then(r=>{
    if(r.ok||r.type==='opaque'){const copy=r.clone();e.waitUntil(caches.open(C).then(c=>c.put(e.request,copy)))}
    return r;
  }).catch(()=>caches.match(e.request).then(m=>m||Response.error())));
});
