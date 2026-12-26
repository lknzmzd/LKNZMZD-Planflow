import {habitKey,habitStats,toggleHabit,validHabits,shift} from './habits.js';import {dayKey} from './core.js';import {weekDays} from './week.js';
const $=id=>document.getElementById(id);let selected=dayKey(),rows=[],failed=false;function read(){try{const raw=localStorage.getItem(habitKey);const next=raw===null?[]:JSON.parse(raw);if(!validHabits(next))throw Error();rows=next;failed=false}catch{failed=true;$('habit-status').textContent='Habit data unreadable. Import a valid backup to recover.'}}
function save(next,recover=false){if(failed&&!recover)return;if(!validHabits(next)){$('habit-status').textContent='Invalid habit data or storage limit reached.';return}try{localStorage.setItem(habitKey,JSON.stringify(next));rows=next;failed=false;$('habit-status').textContent='';renderHabits()}catch{$('habit-status').textContent='Habit changes could not be saved.'}}
function el(tag,text){const n=document.createElement(tag);n.textContent=text;return n}function button(text,fn){const n=el('button',text);n.type='button';n.onclick=fn;return n}
export function renderHabits(){renderDailyHabits();const panel=$('habit-grid');panel.replaceChildren();const today=dayKey(),days=weekDays(selected);$('habit-week').textContent=days[0]+' — '+days[6];const active=rows.filter(h=>!h.archived);const visible=$('habit-archived').checked?rows:active;const stats=active.map(h=>habitStats(h,today));$('habit-summary').textContent=active.length+' active habits · '+stats.filter(s=>s.count>=s.target).length+' weekly targets reached · '+active.filter(h=>h.done.includes(today)).length+' completed today';for(const h of visible){const card=el('article','');card.className='habit-card';const s=habitStats(h,today),weekCount=days.filter(d=>h.done.includes(d)).length;card.append(el('h3',h.title+(h.archived?' (archived)':'')),el('p',weekCount+'/'+h.target+' days this week · '+s.streak+' consecutive days · '+s.total+' total'));const grid=el('div','');grid.className='habit-days';for(const d of days){const b=button(new Date(d+'T12:00:00').toLocaleDateString(undefined,{weekday:'short'})+' '+d.slice(8)+(h.done.includes(d)?' ✓':''),()=>save(rows.map(x=>x.id===h.id?toggleHabit(x,d):x)));b.disabled=failed||h.archived||d>today||d<h.created;b.setAttribute('aria-pressed',String(h.done.includes(d)));grid.append(b)}card.append(grid,button('Edit',()=>{const title=prompt('Habit name',h.title);if(title===null)return;const target=prompt('Days per week (1–7)',h.target);if(target===null)return;save(rows.map(x=>x.id===h.id?{...x,title:title.trim(),target:Number(target)}:x))}),button(h.archived?'Restore':'Archive',()=>save(rows.map(x=>x.id===h.id?{...x,archived:!x.archived}:x))),button('Delete',()=>{if(confirm('Permanently delete this habit and its history?'))save(rows.filter(x=>x.id!==h.id))}));panel.append(card)}if(!visible.length)panel.append(el('p','Create a habit to begin tracking.'))}
read();$('habit-form').onsubmit=e=>{e.preventDefault();const title=$('habit-title').value.trim(),target=Number($('habit-target').value);save([...rows,{id:crypto.randomUUID(),title,target,created:dayKey(),done:[],archived:false}]);if(!failed)$('habit-title').value=''};$('habit-prev').onclick=()=>{selected=shift(selected,-7);renderHabits()};$('habit-next').onclick=()=>{selected=shift(selected,7);renderHabits()};$('habit-today').onclick=()=>{selected=dayKey();renderHabits()};$('habit-archived').onchange=renderHabits;$('habit-export').onclick=()=>{const url=URL.createObjectURL(new Blob([JSON.stringify({version:1,habits:rows},null,2)],{type:'application/json'}));const a=el('a','');a.href=url;a.download='planflow-habits.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)};$('habit-import').onchange=async e=>{try{const file=e.target.files[0];if(!file)return;if(file.size>5000000)throw Error();const x=JSON.parse(await file.text());if(x.version!==1||!validHabits(x.habits))throw Error();if(confirm('Replace all local habits and history?'))save(x.habits,true)}catch{$('habit-status').textContent='Invalid habit backup.'}finally{e.target.value=''}};window.addEventListener('storage',e=>{if(e.key===habitKey||e.key===null){read();renderHabits()}});

export function renderDailyHabits() {
  const today = dayKey();
  const active = rows.filter(h => !h.archived && h.created <= today);
  $('daily-habits').hidden = failed || !active.length;
  const checks = $('daily-checks');
  checks.replaceChildren();
  for (const habit of active) {
    const label = el('label', '');
    const box = document.createElement('input');
    box.type = 'checkbox';
    box.checked = habit.done.includes(today);
    box.onchange = () => {
      const index = active.indexOf(habit);
      save(rows.map(h => h.id === habit.id ? toggleHabit(h, today) : h));
      $('habit-feedback').textContent = $('habit-status').textContent;
      const updated = checks.querySelectorAll('input')[index];
      if (updated === box) box.checked = habit.done.includes(today);
      updated?.focus({preventScroll:true});
    };
    const stats = habitStats(habit, today);
    label.append(box, el('span',habit.title), el('small', stats.count + '/' + stats.target + ' this week'));
    checks.append(label);
  }
}
