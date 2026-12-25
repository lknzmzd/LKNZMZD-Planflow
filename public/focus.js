export const focusKey='planflow.focus.v1';
export const emptyFocus=()=>({active:null,sessions:[]});
export function remaining(a,now=Date.now()){return Math.max(0,a.remaining-(a.started===null?0:Math.max(0,now-a.started)))}
export function pause(a,now=Date.now()){return {...a,remaining:remaining(a,now),started:null}}
export function resume(a,now=Date.now()){return a.started===null?{...a,started:now}:a}
export function finish(state,now=Date.now()){const a=state.active;if(!a)return state;const elapsed=a.duration-remaining(a,now);return {active:null,sessions:elapsed>=1000?[...state.sessions,{id:a.id,taskId:a.taskId,title:a.title,project:a.project,mode:a.mode,elapsed,ended:now,planned:a.duration}].slice(-10000):state.sessions}}
export function report(sessions){const groups=new Map();for(const s of sessions.filter(s=>s.mode==='focus')){const name=s.project||'Unassigned';groups.set(name,(groups.get(name)||0)+s.elapsed)}return [...groups].sort((a,b)=>b[1]-a[1])}
const str=x=>typeof x==='string'&&x.length<=512;const mode=x=>['focus','break'].includes(x);const ms=x=>Number.isFinite(x)&&x>=0&&x<=86400000;
export function validFocus(s){return !!s&&Array.isArray(s.sessions)&&s.sessions.length<=10000&&s.sessions.every(x=>x&&str(x.id)&&str(x.taskId)&&str(x.title)&&str(x.project)&&mode(x.mode)&&ms(x.elapsed)&&ms(x.planned)&&x.elapsed<=x.planned&&Number.isFinite(x.ended))&&(s.active===null||!!s.active&&str(s.active.id)&&str(s.active.taskId)&&str(s.active.title)&&str(s.active.project)&&mode(s.active.mode)&&ms(s.active.duration)&&s.active.duration>0&&ms(s.active.remaining)&&s.active.remaining<=s.active.duration&&(s.active.started===null||Number.isFinite(s.active.started)))}
