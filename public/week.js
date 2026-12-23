import {dayKey} from './core.js';
export function weekDays(date){const d=new Date(date+'T12:00:00');d.setDate(d.getDate()-(d.getDay()+6)%7);return Array.from({length:7},(_,i)=>{const x=new Date(d);x.setDate(x.getDate()+i);return dayKey(x)})}
export function minutes(time){return time?Number(time.slice(0,2))*60+Number(time.slice(3)):null}
export function duration(x){return Number(x.duration||30)}
export function conflicts(x,items){return !!x.time&&!x.done&&items.some(y=>y.id!==x.id&&!y.done&&y.date===x.date&&y.time&&minutes(x.time)<minutes(y.time)+duration(y)&&minutes(y.time)<minutes(x.time)+duration(x))}
