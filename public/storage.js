import {valid} from './core.js';
export const KEY='planflow.v1',SNAPSHOT='planflow.v1.previous';
export function parseItems(raw){try{const x=JSON.parse(raw);return Array.isArray(x)&&x.every(valid)&&new Set(x.map(a=>a.id)).size===x.length?x:null}catch{return null}}
// Returns {items, failed, snapshot}. A missing key is an empty planner, not a failure.
export function loadItems(store){try{const raw=store.getItem(KEY),snapshot=parseItems(store.getItem(SNAPSHOT));if(raw===null)return {items:[],failed:false,snapshot};const items=parseItems(raw);return {items:items||[],failed:!items,snapshot}}catch{return {items:[],failed:true,snapshot:null}}}
// Keeps the last readable state before overwriting. Snapshot failure never blocks the save.
export function storeItems(store,items){if(!Array.isArray(items)||!items.every(valid)||new Set(items.map(a=>a.id)).size!==items.length)throw Error('Invalid activities');const old=store.getItem(KEY);if(old!==null&&parseItems(old))try{store.setItem(SNAPSHOT,old)}catch{}store.setItem(KEY,JSON.stringify(items))}
