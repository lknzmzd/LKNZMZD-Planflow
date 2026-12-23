const $=id=>document.getElementById(id);
function connection(){const on=navigator.onLine;$('connection').textContent=on?'Online':'Offline';$('connection').classList.toggle('offline',!on)}
window.addEventListener('online',connection);window.addEventListener('offline',connection);connection();

if(navigator.storage?.persist){navigator.storage.persisted().then(p=>p||navigator.storage.persist()).then(p=>{$('persistence').textContent=p?'Protected from automatic cleanup':'Browser may clear data; export backups'}).catch(()=>{})}

let prompt=null;
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();prompt=e;$('install').hidden=false});
window.addEventListener('appinstalled',()=>{prompt=null;$('install').hidden=true});
$('install').onclick=async()=>{if(!prompt)return;const p=prompt;prompt=null;$('install').hidden=true;await p.prompt()};
const ios=/iphone|ipad|ipod/i.test(navigator.userAgent);
if(ios&&!navigator.standalone)$('ios-hint').hidden=false;

if('serviceWorker' in navigator){let updating=false;
navigator.serviceWorker.addEventListener('controllerchange',()=>{if(updating)location.reload()});
navigator.serviceWorker.register('sw.js').then(reg=>{
const offer=worker=>{$('update').hidden=false;$('update-now').onclick=()=>{updating=true;worker.postMessage('skip-waiting')}};
if(reg.waiting&&navigator.serviceWorker.controller)offer(reg.waiting);
reg.addEventListener('updatefound',()=>{const w=reg.installing;w.addEventListener('statechange',()=>{if(w.state==='installed'&&navigator.serviceWorker.controller)offer(w)})});
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')reg.update().catch(()=>{})});
}).catch(()=>{$('connection').textContent='Offline mode unavailable'})}
