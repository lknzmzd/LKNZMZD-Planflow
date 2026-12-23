// build.mjs replaces __VERSION__ with a hash of the app files.
const PREFIX='planflow-shell-',CACHE=PREFIX+'__VERSION__';
// './' rather than index.html: Cloudflare Pages redirects /index.html to /.
const ASSETS=['./','app.js','core.js','ics.js','week.js','storage.js','reminders.js','planner.js','pwa.js','style.css','week.css','manifest.webmanifest','icons/icon-192.png','icons/icon-512.png','icons/maskable-512.png','icons/apple-touch-icon.png'];
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(ASSETS.map(u=>new Request(u,{cache:'reload'}))))));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith(PREFIX)&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('message',e=>{if(e.data==='skip-waiting')self.skipWaiting()});
// Cache first from one versioned set, so old and new files are never mixed.
self.addEventListener('fetch',e=>{const r=e.request,url=new URL(r.url);if(r.method!=='GET'||url.origin!==location.origin)return;e.respondWith(caches.open(CACHE).then(async c=>await c.match(r.mode==='navigate'?'./':r,{ignoreSearch:true})||fetch(r)))});
self.addEventListener('notificationclick',e=>{e.notification.close();e.waitUntil(self.clients.matchAll({type:'window'}).then(w=>w.length?w[0].focus():self.clients.openWindow('./')))});
