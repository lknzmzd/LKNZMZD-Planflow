// build.mjs replaces __VERSION__ with a hash of the app files.
const PREFIX='planflow-shell-',CACHE=PREFIX+'__VERSION__';
// './' rather than index.html: Cloudflare Pages redirects /index.html to /.
const ASSETS=['./','app.js','icons.js','dashboard.js','dashboard-ui.js','mark.svg','horizon.svg','plane.svg','fonts/dm-sans-400.woff2','fonts/dm-sans-700.woff2','fonts/fraunces-400.woff2','workspace.js','projects.js','board.js','habits.js','habit-ui.js','focus.js','focus-ui.js','timeline.js','shifts.js','shift-ui.js','goals.js','goals-ui.js','workspace.css','core.js','ics.js','integration.js','shared.js','intelligence.js','calendar-links.js','calendar-links.css','week.js','storage.js','reminders.js','planner.js','sync.js','cloud.js','pwa.js','style.css','week.css','manifest.webmanifest','icons/icon-192.png','icons/icon-512.png','icons/maskable-512.png','icons/apple-touch-icon.png'];
// Take over at once: waiting for a click left other tabs stuck on the old version.
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(ASSETS.map(u=>new Request(u,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith(PREFIX)&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
// Network first, so a reload shows the latest release. The cache is for offline use.
// A page that had to open from the cache takes all its files from there, so versions are not mixed.
const offlinePages=new Set();
async function respond(e){const r=e.request,navigate=r.mode==='navigate',cache=await caches.open(CACHE);
const cached=()=>cache.match(navigate?'./':r,{ignoreSearch:true});
if(!navigate&&offlinePages.has(e.clientId)){const hit=await cached();if(hit)return hit}
try{const res=await fetch(navigate?r.url:r,{cache:'no-cache',signal:AbortSignal.timeout(4000)});
if(res.status>=500)throw Error('server error');
return navigate&&res.redirected?Response.redirect(res.url):res}
catch(err){const hit=await cached();if(!hit)throw err;if(navigate)offlinePages.add(e.resultingClientId);return hit}}
self.addEventListener('fetch',e=>{const r=e.request;const u=new URL(r.url);if(r.method!=='GET'||u.origin!==location.origin||u.pathname.startsWith('/api/'))return;e.respondWith(respond(e))});
self.addEventListener('notificationclick',e=>{e.notification.close();e.waitUntil(self.clients.matchAll({type:'window'}).then(w=>w.length?w[0].focus():self.clients.openWindow('./')))});
