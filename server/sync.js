import {merge} from '../public/sync.js';
import {valid} from '../public/core.js';
import {configured,userEmail} from './access.js';
const LIMIT=1_800_000; // D1 rows are capped at about 2 MB
const reply=(body,status=200)=>new Response(JSON.stringify(body),{status,headers:{'Content-Type':'application/json','Cache-Control':'no-store'}});
const okRecords=r=>r&&typeof r==='object'&&!Array.isArray(r)&&Object.entries(r).every(([id,x])=>id.length>0&&id.length<=512&&!['__proto__','constructor','prototype'].includes(id)&&x&&Number.isSafeInteger(x.t)&&x.t>0&&x.t<Date.now()+86_400_000&&(x.item===null||x.item?.id===id&&!!valid(x.item)));
export async function handleSync(request,env,fetcher){
if(!configured(env))return reply({error:'not-configured'},503);
const user=await userEmail(request,env,fetcher);if(!user)return reply({error:'signed-out'},401);
if(request.headers.get('Origin')!==new URL(request.url).origin||!request.headers.get('Content-Type')?.startsWith('application/json'))return reply({error:'forbidden'},403);
const text=await request.text();if(new TextEncoder().encode(text).length>LIMIT)return reply({error:'too-large'},413);
let records,expectedUser;try{const p=JSON.parse(text);records=p.records;expectedUser=p.expectedUser}catch{}if(expectedUser!==user)return reply({error:'account-mismatch'},409);if(!okRecords(records))return reply({error:'invalid'},400);
await env.DB.prepare('CREATE TABLE IF NOT EXISTS sync (user TEXT PRIMARY KEY, rev INTEGER NOT NULL, data TEXT NOT NULL)').run();
await env.DB.prepare("INSERT OR IGNORE INTO sync (user,rev,data) VALUES (?,0,'{}')").bind(user).run();
// Retry if another device wrote between our read and write.
for(let i=0;i<5;i++){const row=await env.DB.prepare('SELECT rev,data FROM sync WHERE user=?').bind(user).first();
const merged=merge(JSON.parse(row.data),records),data=JSON.stringify(merged);
if(data===row.data)return reply({user,records:merged});
if(new TextEncoder().encode(data).length>LIMIT)return reply({error:'too-large'},413);
const res=await env.DB.prepare('UPDATE sync SET rev=rev+1, data=? WHERE user=? AND rev=?').bind(data,user,row.rev).run();
if(res.meta.changes===1)return reply({user,records:merged})}
return reply({error:'busy'},409)}
