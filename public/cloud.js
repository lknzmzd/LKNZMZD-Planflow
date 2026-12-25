import {toRecords,fromRecords,merge} from './sync.js';
const ON='planflow.sync.on',USER='planflow.sync.user',META='planflow.sync.meta';
export const readMeta=()=>{try{return JSON.parse(localStorage.getItem(META))||{}}catch{return {}}};
export const writeMeta=m=>{try{localStorage.setItem(META,JSON.stringify(m))}catch{}};
export const syncOn=()=>{try{return !!localStorage.getItem(ON)}catch{return false}};
// app provides: items() (null while stored data is unreadable), apply(items,meta), changedMessage
export function startSync(app){const $=id=>document.getElementById(id);let busy=false,again=false,timer;const request=(url,options)=>fetch(url,{...options,signal:AbortSignal.timeout(15000)});
const say=t=>{$('sync-state').textContent=t};
async function run(manual){if(busy){again=true;return}const local=app.items();if(!local)return;busy=true;
try{say('Syncing…');
const identity=await request('api/identity',{cache:'no-store',redirect:'manual'});if(identity.type==='opaqueredirect'||identity.status===401||identity.status===403){if(manual){localStorage.setItem(ON,'1');location.href='api/login';return}say('Sign in again: press Sync');return}if(!identity.ok||!identity.headers.get('Content-Type')?.startsWith('application/json'))throw Error('Sync is not set up on the server');const {user:expectedUser}=await identity.json();if(typeof expectedUser!=='string'||!expectedUser)throw Error('Invalid identity');const linked=localStorage.getItem(USER);if(linked&&linked!==expectedUser)throw Error('This device is linked to '+linked);if(!linked&&!confirm('Sync this browser’s personal activities with '+expectedUser+'?')){say('Sync cancelled');return}localStorage.setItem(USER,expectedUser);const current=app.items();if(!current)return;const res=await request('api/sync',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({expectedUser,records:toRecords(current,readMeta())}),redirect:'manual'});
const signedOut=res.type==='opaqueredirect'||res.status===401||res.status===403;
if(signedOut){if(manual){localStorage.setItem(ON,'1');location.href='api/login';return}say('Sign in again: press Sync');return}
if(!res.headers.get('Content-Type')?.startsWith('application/json'))throw Error('Sync is not set up on the server');
const body=await res.json();if(!res.ok)throw Error({'not-configured':'Sync is not set up on the server','too-large':'Too much data to sync','account-mismatch':'Account changed; sync stopped','busy':'Server busy; retry shortly'}[body.error]||'Sync failed');
const owner=localStorage.getItem(USER);if(owner&&owner!==body.user)throw Error('This device is linked to '+owner);
// Merge again: something may have been edited while the request was in flight.
const now=app.items();if(!now)return;const next=fromRecords(merge(body.records,toRecords(now,readMeta())));
localStorage.setItem(ON,'1');localStorage.setItem(USER,body.user);app.apply(next.items,next.meta);if(JSON.stringify(next.items)!==JSON.stringify(fromRecords(body.records).items))again=true;
say('Synced '+new Date().toLocaleTimeString(undefined,{hour:'2-digit',minute:'2-digit'}))
}catch(e){say(!navigator.onLine||e instanceof TypeError?'Offline: will sync later':e.name==='TimeoutError'?'Sync timed out; retry shortly':e.message)}
finally{busy=false;if(again){again=false;later()}}}
const later=()=>{if(syncOn()){clearTimeout(timer);timer=setTimeout(()=>run(false),1500)}};
$('sync').onclick=()=>run(true);
window.addEventListener('online',later);document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')later()});
setInterval(()=>{if(document.visibilityState==='visible')later()},60000);
if(syncOn())run(false);
return later}
