// Shared by the browser and the server. A record is {t, item}; item null means deleted.
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
// Call on every local save. Only ids present in `before` can become deletions.
export function stamp(meta,before,after,now){const out={...meta},old=new Map(before.map(x=>[x.id,x])),ids=new Set(after.map(x=>x.id));
const next=id=>Math.max(now,(out[id]?.t||0)+1);
for(const x of after)if(!old.has(x.id)||!same(old.get(x.id),x))out[x.id]={t:next(x.id)};
for(const id of old.keys())if(!ids.has(id))out[id]={t:next(id),deleted:true};
return out}
// Items saved before sync existed get t=1, so any later edit or delete wins over them.
export function toRecords(items,meta){const r={};for(const [id,m] of Object.entries(meta))if(m.deleted)r[id]={t:m.t,item:null};for(const x of items)r[x.id]={t:meta[x.id]?.deleted?1:meta[x.id]?.t||1,item:x};return r}
export function fromRecords(records){const items=[],meta={};for(const [id,r] of Object.entries(records)){if(r.item){items.push(r.item);meta[id]={t:r.t}}else meta[id]={t:r.t,deleted:true}}return {items,meta}}
// Newest change per activity wins. Equal times are settled the same way on every side.
export function merge(a,b){const out={...a};for(const [id,r] of Object.entries(b)){const c=Object.hasOwn(out,id)?out[id]:null;if(!c||r.t>c.t||r.t===c.t&&JSON.stringify(r.item)>JSON.stringify(c.item))out[id]=r}return out}
