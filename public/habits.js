import {dayKey} from './core.js';import {weekDays} from './week.js';
export const habitKey='planflow.habits.v1';
export function shift(date,n){const d=new Date(date+'T12:00:00');d.setDate(d.getDate()+n);return dayKey(d)}
export function habitStats(h,date){const days=weekDays(date),done=new Set(h.done),count=days.filter(d=>d<=date&&done.has(d)).length;let cursor=done.has(date)?date:shift(date,-1),streak=0;while(done.has(cursor)&&streak<36600){streak++;cursor=shift(cursor,-1)}return {count,target:h.target,streak,total:done.size}}
export function toggleHabit(h,date,today=dayKey()){if(date>today||date<h.created)return h;return {...h,done:h.done.includes(date)?h.done.filter(d=>d!==date):[...h.done,date].sort()}}
export function validHabits(rows){return Array.isArray(rows)&&rows.length<=200&&new Set(rows.map(h=>h?.id)).size===rows.length&&rows.every(h=>h&&typeof h.id==='string'&&typeof h.title==='string'&&h.title.trim()&&h.title.length<=100&&Number.isInteger(h.target)&&h.target>=1&&h.target<=7&&validDate(h.created)&&Array.isArray(h.done)&&h.done.length<=36600&&h.done.every(d=>validDate(d)&&d>=h.created)&&new Set(h.done).size===h.done.length&&typeof h.archived==='boolean')}
function validDate(d){return typeof d==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(d)&&Number.isFinite(+new Date(d+'T12:00:00Z'))&&new Date(d+'T12:00:00Z').toISOString().slice(0,10)===d}
