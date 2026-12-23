import test from 'node:test';import assert from 'node:assert/strict';
import {parseQuick,planDay} from '../public/planner.js';import {complete} from '../public/core.js';
const now=new Date(2026,11,23,10,7); // Wednesday
test('quick add reads explicit parts',()=>assert.deepEqual(parseQuick('Dentist tomorrow at 14:30 45m !high every week',now),{date:'2026-12-24',time:'14:30',duration:45,priority:'high',repeat:'weekly',title:'Dentist'}));
test('weekday, 12-hour clock and hours',()=>{const q=parseQuick('Gym friday 7pm 2h',now);assert.deepEqual([q.date,q.time,q.duration,q.title],['2026-12-25','19:00',120,'Gym']);assert.equal(parseQuick('Sync wednesday',now).date,'2026-12-30');assert.equal(parseQuick('Lunch 12am',now).time,'00:00')});
test('ordinary words and bad values stay in the title',()=>{for(const t of ['Buy 2 sun hats','Read 1984','Fix bug 2026-02-30','Meet at 25:00']){const q=parseQuick(t,now);assert.equal(q.title,t);assert.equal(q.time,'')}});
const task=(id,extra)=>({id,title:id,date:'2026-12-23',time:'',duration:60,type:'task',priority:'normal',repeat:'none',done:false,...extra});
test('plan skips busy time, starts after now, puts high first',()=>{const items=[task('meeting',{type:'appointment',time:'11:00'}),task('later'),task('urgent',{priority:'high',duration:30}),task('huge',{duration:600})];assert.deepEqual(planDay(items,'2026-12-23',now).map(p=>[p.id,p.time]),[['urgent','10:15'],['later','12:00']]);assert.deepEqual(planDay(items,'2026-12-22',now),[])});
test('planned time does not carry to the next occurrence',()=>{const [,next]=complete([task('a',{repeat:'daily',time:'09:00',autoTime:true})],'a');assert.equal(next.time,'')});
