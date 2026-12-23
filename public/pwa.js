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

if('serviceWorker' in navigator){
// The first install also changes the controller; only a replacement is an update.
let controlled=!!navigator.serviceWorker.controller;
navigator.serviceWorker.addEventListener('controllerchange',()=>{if(controlled)$('update').hidden=false;controlled=true});
$('update-now').onclick=()=>location.reload();
navigator.serviceWorker.register('sw.js').then(reg=>{
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')reg.update().catch(()=>{})});
}).catch(()=>{$('connection').textContent='Offline mode unavailable'})}
