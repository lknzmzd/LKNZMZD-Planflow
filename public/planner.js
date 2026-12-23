import {dayKey} from './core.js';
import {minutes,duration} from './week.js';
const DAYS=['sunday','monday','tuesday','wednesday','thursday','friday','saturday'];
const EVERY={day:'daily',weekday:'weekdays',week:'weekly',month:'monthly',year:'yearly'};
const clock=m=>String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0');
const addDays=(now,n)=>{const d=new Date(now.getFullYear(),now.getMonth(),now.getDate()+n,12);return dayKey(d)};

// "Dentist tomorrow 14:30 45m !high every week". Only explicit forms are read; other words stay in the title.
export function parseQuick(text,now=new Date(),fallback=dayKey(now)){
  let rest=' '+text+' ';const out={date:fallback,time:'',duration:30,priority:'normal',repeat:'none'};
  const take=(re,use)=>{const m=re.exec(rest);if(m&&use(m)!==false)rest=rest.slice(0,m.index)+' '+rest.slice(m.index+m[0].length)};
  take(/(?<=\s)every (day|weekday|week|month|year)(?=\s)/i,m=>{out.repeat=EVERY[m[1].toLowerCase()]});
  take(/(?<=\s)!(high|low)(?=\s)/i,m=>{out.priority=m[1].toLowerCase()});
  let dated=false;
  take(/(?<=\s)(\d{4})-(\d{2})-(\d{2})(?=\s)/,m=>{const key=m[0],d=new Date(key+'T12:00:00');if(!Number.isFinite(+d)||dayKey(d)!==key)return false;out.date=key;dated=true});
  if(!dated)take(/(?<=\s)(today|tomorrow|sunday|monday|tuesday|wednesday|thursday|friday|saturday)(?=\s)/i,m=>{const w=m[1].toLowerCase();out.date=addDays(now,w==='today'?0:w==='tomorrow'?1:(DAYS.indexOf(w)-now.getDay()+7)%7||7)});
  take(/(?<=\s)(?:at )?([01]?\d|2[0-3]):([0-5]\d)(?=\s)/i,m=>{out.time=clock(Number(m[1])*60+Number(m[2]))});
  if(!out.time)take(/(?<=\s)(?:at )?(1[0-2]|[1-9])(?::([0-5]\d))? ?(am|pm)(?=\s)/i,m=>{out.time=clock((Number(m[1])%12+(m[3].toLowerCase()==='pm'?12:0))*60+Number(m[2]||0))});
  take(/(?<=\s)(\d{1,4}) ?(m|min|h)(?=\s)/i,m=>{const n=Number(m[1])*(m[2].toLowerCase()==='h'?60:1);if(n<5||n>1440)return false;out.duration=n});
  out.title=rest.replace(/\s+/g,' ').trim();
  return out;
}

// Fits untimed, unfinished tasks of one day into free gaps between 09:00 and 18:00. High priority goes first.
export function planDay(items,date,now=new Date(),start=540,end=1080){
  if(date<dayKey(now))return [];
  const from=date===dayKey(now)?Math.max(start,Math.ceil((now.getHours()*60+now.getMinutes())/15)*15):start;
  const busy=items.filter(x=>x.date===date&&!x.done&&x.time).map(x=>[minutes(x.time),minutes(x.time)+duration(x)]);
  const rank={high:0,normal:1,low:2},plan=[];
  for(const x of items.filter(x=>x.date===date&&!x.done&&!x.time&&x.type==='task').sort((a,b)=>rank[a.priority]-rank[b.priority])){
    let at=from;
    for(const [s,e] of [...busy].sort((a,b)=>a[0]-b[0]))if(at<e&&at+duration(x)>s)at=e;
    if(at+duration(x)>end)continue;
    busy.push([at,at+duration(x)]);plan.push({id:x.id,title:x.title,time:clock(at)});
  }
  return plan;
}
