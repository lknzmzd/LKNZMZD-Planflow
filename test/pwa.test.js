import test from 'node:test';import assert from 'node:assert/strict';import {readFile,access} from 'node:fs/promises';
import {KEY,SNAPSHOT,loadItems,storeItems} from '../public/storage.js';
const mem=()=>{const m=new Map();return {getItem:k=>m.has(k)?m.get(k):null,setItem:(k,v)=>m.set(k,String(v))}};
const item={id:'a',title:'Task',date:'2026-12-23',type:'task',repeat:'none',priority:'normal',done:false};
test('empty storage is not a failure',()=>assert.deepEqual(loadItems(mem()),{items:[],failed:false,snapshot:null}));
test('previous state survives corruption',()=>{const s=mem();storeItems(s,[item]);storeItems(s,[]);s.setItem(KEY,'{broken');const r=loadItems(s);assert.equal(r.failed,true);assert.deepEqual(r.snapshot,[item])});
test('corrupt data never replaces the snapshot',()=>{const s=mem();storeItems(s,[item]);storeItems(s,[item]);s.setItem(KEY,'bad');storeItems(s,[]);assert.equal(JSON.parse(s.getItem(SNAPSHOT)).length,1)});
test('every precached file exists',async()=>{const sw=await readFile('public/sw.js','utf8');const list=/ASSETS=\[([^\]]*)\]/.exec(sw)[1].match(/'[^']+'/g).map(x=>x.slice(1,-1));for(const f of list)await access('public/'+(f==='./'?'index.html':f));for(const f of ['app.js','pwa.js','storage.js'])assert.ok(list.includes(f))});
