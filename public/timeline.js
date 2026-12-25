import {minutes,duration} from './week.js';
export function intervals(items,date){return items.filter(x=>x.date===date&&!x.done&&x.time).map(x=>({id:x.id,start:minutes(x.time),end:Math.min(1440,minutes(x.time)+duration(x))})).filter(x=>Number.isFinite(x.start)&&x.end>x.start).sort((a,b)=>a.start-b.start||a.end-b.end)}
export function availability(items,date,start=540,end=1080){if(!Number.isInteger(start)||!Number.isInteger(end)||start<0||end>1440||start>=end)return [];let cursor=start;const free=[];for(const x of intervals(items,date)){if(x.end<=cursor||x.start>=end)continue;if(x.start>cursor)free.push({start:cursor,end:Math.min(x.start,end)});cursor=Math.max(cursor,x.end);if(cursor>=end)break}if(cursor<end)free.push({start:cursor,end});return free}
export function lanes(items,date){const ends=[];return intervals(items,date).map(x=>{let lane=ends.findIndex(e=>e<=x.start);if(lane<0)lane=ends.length;ends[lane]=x.end;return {...x,lane}})}
export function clock(n){return String(Math.floor(n/60)).padStart(2,'0')+':'+String(n%60).padStart(2,'0')}
export function snap(n,length){return Math.max(0,Math.min(Math.floor((1440-length)/15)*15,Math.round(n/15)*15))}
