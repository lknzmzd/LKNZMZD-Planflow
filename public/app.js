import {startDashboard,drawDashboard} from './dashboard-ui.js';
import {agendaItems,matchesQuery} from './dashboard.js';
import {icon} from './icons.js';
import {renderGoals} from './goals-ui.js';
import {renderShifts} from './shift-ui.js';
import {availability,lanes,clock,snap} from './timeline.js';
import {renderFocus} from './focus-ui.js';
import {renderHabits} from './habit-ui.js';
import {stages,stageNames,stage,boardGroups,moveTask} from './board.js';
import {parseTags,parseChecklist,projectGroups} from './projects.js';
import {filterActivities,insights} from './workspace.js';
import {briefing,command} from './intelligence.js';
import {parseTransfer,mergeTransfer,sources} from './integration.js';
import {calendarLinks} from './calendar-links.js';
import {exportCalendar,importCalendar,mergeCalendar} from './ics.js';
import {weekDays,duration,conflicts,minutes} from './week.js';
import {dayKey,valid,complete} from './core.js';
import {KEY,loadItems,storeItems} from './storage.js';
import {parseQuick} from './planner.js';
import {stamp} from './sync.js';
import {startSync,readMeta,writeMeta,syncOn} from './cloud.js';
import {dueReminders,reminderKey,hasReminder} from './reminders.js';
const $=id=>document.getElementById(id);let items=[],view='today',selected=dayKey(),month=new Date(),editing=null,loadFailed=false;
function status(s){$('status').textContent=s}
function read(){let loaded;try{loaded=loadItems(localStorage)}catch{loaded={items:[],failed:true,snapshot:null}}items=loaded.items;loadFailed=loaded.failed;$('restore').hidden=!(loadFailed&&loaded.snapshot);$('restore').onclick=()=>{if(confirm('Restore '+loaded.snapshot.length+' activities from the last saved copy? The most recent change may be missing.'))save(loaded.snapshot,true)};status(loadFailed?'Stored data could not be read. Restore the last saved copy or import a backup.':'')}
read();
function save(next,recover=false){if(loadFailed&&!recover){status('Recover stored data before editing.');return false}try{storeItems(localStorage,next);writeMeta(stamp(readMeta(),items,next,Date.now()));items=next;changed();loadFailed=false;$('undo').hidden=true;$('restore').hidden=true;status('');render();return true}catch{status('Storage unavailable. Changes were not saved.');return false}}
function el(tag,txt,cls){const n=document.createElement(tag);n.textContent=txt;if(cls)n.className=cls;return n}
function btn(txt,fn){const n=el('button',txt);n.onclick=fn;return n}
function navigate(target, date) {
  if (date) {
    selected = date;
    month = new Date(selected + 'T12:00:00');
    if (date === dayKey()) target = 'today';
  } else if (target === 'month') {
    month = new Date(selected + 'T12:00:00');
  } else if (target === 'today' || !['week','month','timeline'].includes(target)) {
    selected = dayKey();
    month = new Date();
  }
  if (target === 'timeline') $('timeline-date').value = selected;
  if (target === 'overdue' || target === 'upcoming') $('filter-state').value = '';
  view = target;
  render();
  window.scrollTo(0,0);
}

function render() {
  renderWeek();
  renderWorkspace();
  renderProjects();
  renderBoard();
  $('habit-panel').hidden = view !== 'habits';
  if (view === 'habits') renderHabits();
  $('focus-panel').hidden = view !== 'focus';
  if (view === 'focus') renderFocus(items);
  renderTimeline();
  $('goal-panel').hidden = view !== 'goals';
  if (view === 'goals') renderGoals(items);
  $('shift-panel').hidden = view !== 'shifts';
  if (view === 'shifts') renderShifts((blocks, month) => {
    const keep = items.filter(x => !(typeof x.shiftDate === 'string' && x.shiftDate.startsWith(month) && x.id.startsWith('shift:')));
    change([...keep,...blocks], 'Roster published to calendar.');
  });
  if (drawDashboard({view, items, selected, month, navigate})) {
    renderAgenda();
    showQuickPreview();
  }
}

function showOptions(x) {
  const dialog = $('activity-options');
  const box = $('option-buttons');
  $('options-title').textContent = x.title;
  box.replaceChildren();
  function action(symbol, label, run) {
    const b = btn(label, () => {
      dialog.close();
      if (!items.includes(x)) {
        status('This activity changed elsewhere. Open it again.');
        return;
      }
      run();
    });
    b.prepend(icon(symbol));
    box.append(b);
  }
  action('edit','Edit activity', () => open(x));
  action('copy','Duplicate', () => {
    const copy = {...x,id:crypto.randomUUID(),title:('Copy of '+x.title).slice(0,200),
      done:false,stage:'todo',checklist:(x.checklist||[]).map(s => ({...s,done:false})),
      seriesId:'',calendarUid:'',source:'',externalId:''};
    delete copy.shiftDate;
    change([...items,copy],'Activity duplicated.');
  });
  if (!x.done) {
    action('timer','Focus on this activity', () => {
      navigate('focus');
      $('focus-task').value = x.id;
      $('focus-mode').value = 'focus';
    });
    for (const [provider,url] of Object.entries(calendarLinks(x))) {
      const link = el('a',provider === 'google' ? 'Google Calendar' : 'Outlook','calendar-link');
      link.prepend(icon('up'));
      link.href = url;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      box.append(link);
    }
    box.append(el('small','Opening a calendar draft shares this activity’s title, notes and dates with the provider.'));
  }
  action('trash','Delete activity', () => change(items.filter(z => z.id !== x.id),'Deleted “'+x.title+'”.'));
  dialog.showModal();
}

function activityRow(x, daily, dayItems) {
  const row = el('article','', x.done ? 'item done' : 'item');
  const check = btn('', () => {
    if (x.done) boardMove(x.id,x.stage || 'todo');
    else change(complete(items,x.id),'Completed “'+x.title+'”.');
  });
  check.className = 'complete';
  check.disabled = x.done && x.repeat !== 'none';
  check.setAttribute('aria-label',(check.disabled ? 'Completed recurring activity ' : x.done ? 'Reopen ' : 'Complete ') + x.title);
  if (x.done) check.append(icon('check'));
  const core = el('div','','item-copy');
  const title = btn(x.title, () => open(x));
  title.className = 'item-title';
  const meta = el('div','','item-meta');
  const when = [daily ? '' : x.date, x.time, duration(x) + ' min', x.repeat !== 'none' && x.repeat].filter(Boolean).join(' · ');
  const time = el('span',when);
  time.prepend(icon('clock'));
  meta.append(time);
  if (x.project || x.category) meta.append(el('span',x.project || x.category,'category'));
  if (x.type !== 'task') meta.append(el('span',x.type));
  if (x.priority !== 'normal') {
    const flag = el('span',x.priority, x.priority);
    flag.prepend(icon('flag'));
    meta.append(flag);
  }
  if (conflicts(x,dayItems)) meta.append(el('span','Time conflict','high'));
  core.append(title,meta);
  if (Object.hasOwn(sources,x.source)) core.append(el('small','Imported from '+sources[x.source]));
  if (x.tags?.length) core.append(el('small',x.tags.map(t => '#'+t).join(' '),'tag-line'));
  if (x.notes) core.append(el('p',x.notes));
  if (x.checklist?.length) core.append(checklistNode(x));
  const options = btn('', () => showOptions(x));
  options.className = 'icon-button';
  options.setAttribute('aria-label','Actions for ' + x.title);
  options.append(icon('more'));
  row.append(check,core,options);
  return row;
}

function renderAgenda() {
  const daily = view === 'today' || view === 'day';
  const base = agendaItems(items,view,selected);
  const rows = filterActivities(base.filter(x => matchesQuery(x,$('search').value)), {
    category:$('filter-category').value, priority:$('filter-priority').value,
    state:$('filter-state').value, type:$('filter-type').value, sort:$('filter-sort').value
  });
  const agenda = $('agenda');
  agenda.replaceChildren();
  const byDay = new Map();
  for (const x of base) {
    if (!byDay.has(x.date)) byDay.set(x.date,[]);
    byDay.get(x.date).push(x);
  }
  for (const x of rows) agenda.append(activityRow(x,daily,byDay.get(x.date)));
  const filtered = !rows.length && base.length > 0;
  $('empty').hidden = !!rows.length || loadFailed;
  $('empty-title').textContent = filtered ? 'No matching activities' :
    ({overdue:'Nothing overdue', upcoming:'Nothing coming up', all:'No activities yet'})[view] || 'Nothing scheduled yet';
  $('empty-note').textContent = filtered ? 'Clear your filters to see the full list.' : daily ?
    'Add an activity above or start with a template.' : 'Use New activity to plan something.';
  $('filter-reset-empty').hidden = !filtered;
  $('starters').hidden = loadFailed || !daily || base.length > 0;
  $('plan').hidden = !daily || selected < dayKey() || !base.some(x => !x.done && !x.time && x.type === 'task');
}

function open(x = {}) {
  editing = x.id ? x : null;
  const f = $('form');
  f.reset();
  for (const [key,value] of Object.entries({date:selected,...x})) {
    const field = f.elements.namedItem(key);
    if (field && field.type !== 'file') field.value = value;
  }
  f.elements.namedItem('boardStage').value = x.stage || 'todo';
  f.elements.namedItem('tagsText').value = (x.tags || []).join(', ');
  f.elements.namedItem('checklistText').value = (x.checklist || []).map(s => s.title).join('\n');
  $('editor-error').textContent = '';
  $('editor-heading').textContent = editing ? 'Edit activity' : 'New activity';
  $('repeat-section').open = !!((x.repeat && x.repeat !== 'none') || hasReminder(x));
  $('workflow-section').open = !!(x.tags?.length || x.checklist?.length || x.stage && x.stage !== 'todo');
  $('editor').showModal();
  $('editor').scrollTop = 0;
}

$('form').onsubmit = e => {
  e.preventDefault();
  const error = message => { $('editor-error').textContent = message; };
  const before = items.find(a => a.id === editing?.id);
  if (editing && JSON.stringify(before) !== JSON.stringify(editing)) {
    error('This activity changed in another window. Close and reopen it before editing.');
    return;
  }
  const x = {...before, ...Object.fromEntries(new FormData(e.target)), id:editing?.id || crypto.randomUUID(), done:before?.done || false};
  x.title = x.title.trim();
  x.stage = x.boardStage || 'todo';
  delete x.boardStage;
  x.project = x.project.trim();
  x.tags = parseTags(x.tagsText);
  x.checklist = parseChecklist(x.checklistText,before?.checklist);
  delete x.tagsText;
  delete x.checklistText;
  if (before?.date !== x.date) delete x.anchorDay;
  if (before?.time !== x.time) delete x.autoTime;
  if (!x.title) return error('Add a title to your activity.');
  if (x.repeatUntil && x.repeatUntil < x.date) {
    $('repeat-section').open = true;
    return error('The end of the series must be on or after the activity date.');
  }
  if (x.time && minutes(x.time) + duration(x) > 1440) return error('Choose a time and duration that end by midnight.');
  if (!valid(x)) return error('Check the activity details.');
  if (!save([...items.filter(a => a.id !== x.id), x])) return error($('status').textContent);
  $('editor').close();
  if (hasReminder(x) && window.Notification?.permission === 'default') Notification.requestPermission();
  remind();
};
$('cancel').onclick = () => $('editor').close();
$('new').onclick = () => open();
$('search').oninput = render;
for (const [id,delta] of [['prev',-1],['next',1]]) {
  $(id).onclick = () => { month = new Date(month.getFullYear(),month.getMonth()+delta,1); if(view==='month') selected=dayKey(month); render(); };
}
startDashboard({navigate,edit:open,getItems:() => items,date:() => selected,render});
$('export').onclick=()=>{const u=URL.createObjectURL(new Blob([JSON.stringify({version:1,items},null,2)],{type:'application/json'}));const a=el('a','');a.href=u;a.download='planflow-backup.json';a.click();setTimeout(()=>URL.revokeObjectURL(u),1000)};$('import').onchange=async e=>{try{const file=e.target.files[0];if(!file)return;if(file.size>5000000)throw Error();const x=JSON.parse(await file.text());if(x.version!==1||!Array.isArray(x.items)||!x.items.every(valid)||new Set(x.items.map(a=>a.id)).size!==x.items.length)throw Error();if(confirm('Replace current activities with this backup?'+(syncOn()?' Sync will apply this to your other devices too.':''))){save(x.items,true);$('settings').close()}}catch{$('settings').close();status('Invalid backup file.')}finally{e.target.value=''}};render();
function renderWeek(){const panel=$('week-panel');panel.hidden=view!=='week';if(panel.hidden)return;const days=weekDays(selected);$('week-label').textContent=days[0]+' — '+days[6];const grid=$('week-grid');grid.replaceChildren();for(const date of days){const col=el('section','','week-day');const rows=items.filter(x=>x.date===date).sort((a,b)=>(a.time||'99').localeCompare(b.time||'99'));col.append(el('strong',new Date(date+'T12:00:00').toLocaleDateString(undefined,{weekday:'short',day:'numeric',month:'short'})),el('small',rows.filter(x=>x.time&&!x.done).reduce((s,x)=>s+duration(x),0)+' min planned'));col.append(btn('+ Add',()=>{selected=date;open()}));col.ondragover=e=>e.preventDefault();col.ondrop=e=>{e.preventDefault();const id=e.dataTransfer.getData('text/plain');if(items.some(x=>x.id===id&&!x.done))change(items.map(x=>x.id===id&&x.date!==date?{...x,date,anchorDay:undefined}:x),'Activity moved.')};for(const x of rows){const b=btn((x.time||'Unscheduled')+' · '+x.title+(conflicts(x,items)?' ⚠ Conflict':''),()=>open(x));b.className='week-block'+(x.done?' done':'');b.draggable=!x.done;b.ondragstart=e=>e.dataTransfer.setData('text/plain',x.id);col.append(b)}grid.append(col)}}
for(const [id,delta] of [['week-prev',-7],['week-next',7]])$(id).onclick=()=>{const d=new Date(selected+'T12:00:00');d.setDate(d.getDate()+delta);selected=dayKey(d);render()};$('week-today').onclick=()=>{selected=dayKey();render()};

$('ics-export').onclick=()=>{const u=URL.createObjectURL(new Blob([exportCalendar(items)],{type:'text/calendar'}));const a=el('a','');a.href=u;a.download='planflow.ics';a.click();setTimeout(()=>URL.revokeObjectURL(u),1000)};$('ics-import').onchange=async e=>{try{const file=e.target.files[0];if(!file)return;if(file.size>5000000)throw Error();const result=importCalendar(await file.text());const merged=mergeCalendar(items,result.items);const added=merged.length-items.length;if(confirm('Import '+added+' new events? '+result.skipped+' unsupported events skipped.')){$('settings').close();if(save(merged))status('Imported '+added+' events; '+(result.items.length-added)+' duplicates and '+result.skipped+' unsupported events skipped.')}}catch{$('settings').close();status('Calendar import failed.')}finally{e.target.value=''}};

// Keep a second window (tab + installed app) from overwriting newer data.
window.addEventListener('storage',e=>{if(e.key===KEY||e.key===null){read();$('undo').hidden=true;render()}});
// An installed app can stay open past midnight.
let openDay=dayKey(), hour=new Date().getHours();
function refreshClock() {
  if (document.visibilityState !== 'visible') return;
  const now = new Date();
  const date = dayKey(now);
  if (date === openDay && hour === now.getHours()) return;
  if (date !== openDay && view === 'today') { selected = date; month = now; }
  if (view === 'day' && selected === date) view = 'today';
  openDay = date;
  hour = now.getHours();
  if (view === 'today' || view === 'day') render();
}
document.addEventListener('visibilitychange',refreshClock);
setInterval(refreshClock,30000);

// Reminders run only while Planflow is open; there is no push server.
const SHOWN='planflow.reminded';
function shownList(){try{const x=JSON.parse(localStorage.getItem(SHOWN)||'[]');return Array.isArray(x)?x:[]}catch{return []}}
function remind(){const shown=shownList(),due=dueReminders(items,Date.now(),shown);if(!due.length)return;try{localStorage.setItem(SHOWN,JSON.stringify([...shown,...due.map(reminderKey)].slice(-500)))}catch{}
for(const x of due){const when=x.date+(x.time?' '+x.time:'');const row=el('p',x.title+' · '+when);$('reminder-list').append(row);$('reminders').hidden=false;
if(window.Notification?.permission==='granted')navigator.serviceWorker?.ready.then(r=>r.showNotification(x.title,{body:when,tag:reminderKey(x),icon:'icons/icon-192.png'})).catch(()=>{})}}
$('reminders-close').onclick=()=>{$('reminders').hidden=true;$('reminder-list').replaceChildren()};
remind();setInterval(remind,20000);document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')remind()});

// Save with a one-step undo. Undo is refused if anything changed the list since.
function change(next,message){const before=items;if(!save(next))return;$('undo-text').textContent=message;$('undo').hidden=false;$('undo-button').onclick=()=>{if(items===next)save(before);$('undo').hidden=true}}
function quickDraft() {
  const now = new Date();
  const fallback = view === 'day' || view === 'week' ? selected : dayKey(now);
  return parseQuick($('quick-text').value, now, fallback);
}
function showQuickPreview() {
  const out = $('quick-preview');
  if (!$('quick-text').value.trim()) { out.textContent = ''; return; }
  const q = quickDraft();
  const d = new Date(q.date + 'T12:00:00').toLocaleDateString('en',{weekday:'short',month:'short',day:'numeric',year:'numeric'});
  out.textContent = [d,q.time,q.duration + ' min',q.priority !== 'normal' && q.priority,q.repeat !== 'none' && q.repeat].filter(Boolean).join(' · ');
}
$('quick-text').oninput = showQuickPreview;
$('quick').onsubmit=e=>{e.preventDefault();const q=quickDraft();
if(!q.title){status('Add a title to the activity.');return}if(q.time&&minutes(q.time)+q.duration>1440){status('Activity must end before midnight.');return}
const x={...q,title:q.title.slice(0,200),id:crypto.randomUUID(),type:'task',category:'Personal',notes:'',done:false};if(!valid(x)){status('Check the title, date and time.');return}
change([...items,x],'Added “'+x.title+'” for '+x.date+(x.time?' at '+x.time:'')+'.');if(items.includes(x)){$('quick-text').value='';showQuickPreview();if((view==='today'||view==='day')&&x.date!==selected)navigate('day',x.date)}};
// Applying synced data must not count as a new local edit, so it bypasses save().
var changed=()=>{};
changed=startSync({items:()=>loadFailed?null:items,apply(next,meta){const key=list=>JSON.stringify([...list].sort((a,b)=>a.id<b.id?-1:1));
if(key(next)!==key(items)){try{storeItems(localStorage,next)}catch{status('Storage unavailable. Synced changes were not saved.');return}items=next;$('undo').hidden=true;render();remind()}writeMeta(meta)}});

$('integration-open').onclick=()=>$('integration-dialog').showModal();$('integration-close').onclick=()=>$('integration-dialog').close();$('integration-file').onchange=async e=>{try{const file=e.target.files[0];if(!file)return;if(file.size>1000000)throw Error('File exceeds 1 MB');$('integration-text').value=await file.text()}catch(err){$('integration-status').textContent=err.message}finally{e.target.value=''}};$('integration-form').onsubmit=e=>{e.preventDefault();try{const incoming=parseTransfer($('integration-text').value),result=mergeTransfer(items,incoming);if(!confirm('Import '+result.added+' activities? '+result.duplicates+' duplicates skipped.'))return;if(save(result.items)){$('integration-dialog').close();$('settings').close();$('integration-text').value='';status('Imported '+result.added+' ecosystem activities.')}}catch(err){$('integration-status').textContent=err.message}};

let proposal = null;
const preview = () => {
  const date = $('intel-date').value;
  const start = minutes($('intel-start').value);
  const end = minutes($('intel-end').value);
  if (!date || start === null || end === null || start >= end) return null;
  return briefing(items, date, new Date(), start, end);
};

function showBriefing() {
  const b = preview();
  const result = $('intel-result');
  const apply = $('intel-apply');
  $('intel-feedback').textContent = '';
  proposal = null;
  apply.disabled = true;
  apply.textContent = 'Apply schedule';
  if (!b) {
    result.textContent = 'Choose a valid date and planning window.';
    return;
  }
  proposal = {items, plan:b.plan};
  result.replaceChildren(el('p',b.today.length + ' open · ' + b.scheduledMinutes +
    ' min scheduled · ' + b.overdue.length + ' overdue before this day','plan-summary'));
  const selectedIds = new Set(b.plan.map(p => p.id));
  const refresh = () => {
    apply.disabled = !selectedIds.size;
    apply.textContent = selectedIds.size ? 'Schedule ' + selectedIds.size +
      (selectedIds.size === 1 ? ' task' : ' tasks') : 'Apply schedule';
  };
  result.append(el('h3','Suggested schedule'));
  if (!b.plan.length) {
    result.append(el('p',b.unscheduled.length ? 'No open tasks fit this window. Try a longer window or a later date.' :
      'Add tasks without a time to see suggestions here.'));
    if (!b.unscheduled.length) {
      const add = btn('Add a task',() => {
        $('intel-dialog').close();
        open({date:b.date});
      });
      add.prepend(icon('plus'));
      result.append(add);
    }
  }
  for (const p of b.plan) {
    const row = el('label','','schedule-row');
    const check = document.createElement('input');
    check.type = 'checkbox';
    check.checked = true;
    check.onchange = () => {
      if (check.checked) selectedIds.add(p.id);
      else selectedIds.delete(p.id);
      refresh();
    };
    const x = b.today.find(a => a.id === p.id);
    row.append(check, el('strong', p.time), el('span',p.title), el('small',duration(x) + ' min'));
    result.append(row);
  }
  refresh();
  proposal.selectedIds = selectedIds;
  for (const [heading, rows] of [
    ['Time conflicts',b.clashes], ['Outside the window',b.unscheduled], ['Deadlines through Sunday',b.deadlines]
  ]) {
    if (!rows.length) continue;
    result.append(el('h3',heading));
    for (const x of rows) result.append(el('p', [x.date !== b.date && x.date,x.time,x.title].filter(Boolean).join(' · ')));
  }
  const load = el('div','','weekly-load');
  for (const day of b.load) {
    const name = new Date(day.date+'T12:00:00').toLocaleDateString('en',{weekday:'short'});
    const cell = el('div','');
    const meter = document.createElement('progress');
    meter.max = b.capacity;
    meter.value = day.minutes;
    meter.setAttribute('aria-label',day.date + ' · ' + day.minutes + ' minutes');
    if (day.minutes > b.capacity) cell.className = 'over-capacity';
    if (day.date === b.date) cell.classList.add('current-day');
    cell.append(el('strong',name),meter,el('small',day.minutes+'m'));
    load.append(cell);
  }
  result.append(el('h3','Weekly workload'), load, el('small', 'Estimated open work against a ' + b.capacity + ' min daily window.'));
}

$('intel-open').onclick = () => {
  $('intel-date').value = view === 'day' ? selected : dayKey();
  showBriefing();
  $('intel-dialog').showModal();
  $('intel-dialog').scrollTop = 0;
};
$('plan').onclick = () => $('intel-open').click();
$('intel-close').onclick = () => $('intel-dialog').close();
$('intel-refresh').onclick = showBriefing;
for (const id of ['intel-date','intel-start','intel-end']) $(id).onchange = showBriefing;

$('intel-apply').onclick = () => {
  const current = preview();
  if (!current || !proposal || proposal.items !== items || JSON.stringify(current.plan) !== JSON.stringify(proposal.plan)) {
    showBriefing();
    $('intel-feedback').textContent = 'The schedule changed. Review the refreshed suggestions before applying.';
    return;
  }
  const times = new Map(current.plan.filter(p => proposal.selectedIds.has(p.id)).map(p => [p.id,p.time]));
  if (!times.size) return;
  const next = items.map(x => times.has(x.id) ? {...x,time:times.get(x.id),autoTime:true} : x);
  change(next,'Applied suggested times.');
  if (items === next) {
    $('intel-dialog').close();
    navigate('day',current.date);
  } else $('intel-feedback').textContent = $('status').textContent;
};
$('intel-command').onclick=()=>{try{const result=command($('intel-input').value,items);$('intel-output').value=JSON.stringify(result,null,2)}catch(e){$('intel-output').value=e.message}};

function renderWorkspace(){document.body.dataset.view=view;const p=$('insights');p.hidden=view!=='analytics';if(p.hidden)return;const b=insights(items);p.replaceChildren(el('h3','This week'),el('p',b.done+' of '+b.total+' activities completed · '+b.rate+'% completion'),el('p',b.overdue+' overdue · '+b.conflicts+' conflicting activities'));for(const d of b.days){const row=el('div','','load-row');row.append(el('strong',d.date),el('span',Math.round(d.completed/60*10)/10+' / '+Math.round(d.planned/60*10)/10+' hours'));const meter=document.createElement('progress');meter.max=Math.max(1,d.planned);meter.value=d.completed;meter.setAttribute('aria-label','Completed planned minutes on '+d.date);row.append(meter);p.append(row)}}for(const id of ['filter-category','filter-priority','filter-state','filter-type','filter-sort'])$(id).onchange=render;$('filter-reset').onclick=()=>{for(const id of ['filter-category','filter-priority','filter-state','filter-type'])$(id).value='';$('filter-sort').value='date';$('search').value='';render()};function checklistNode(x){const box=el('div','','task-checklist');box.append(el('small',x.checklist.filter(s=>s.done).length+'/'+x.checklist.length+' steps'));x.checklist.forEach((s,i)=>{const label=el('label','');const input=document.createElement('input');input.type='checkbox';input.checked=s.done;input.onchange=()=>change(items.map(a=>a.id===x.id?{...a,checklist:a.checklist.map((v,j)=>j===i?{...v,done:input.checked}:v)}:a),'Checklist updated.');label.append(input,document.createTextNode(s.title));box.append(label)});return box}
function renderProjects(){const panel=$('projects-panel');panel.hidden=view!=='projects';if(panel.hidden)return;panel.replaceChildren(el('h3','Project overview'),el('p','Projects are grouped by name. Assign a project when creating or editing an activity.'));const groups=projectGroups(items);if(!groups.length)panel.append(el('p','Create an activity to start your first project.'));for(const g of groups){const card=el('section','','project-card');card.append(el('h3',g.name),el('p',g.done+'/'+g.total+' activities · '+g.stepsDone+'/'+g.steps+' checklist steps'));const meter=document.createElement('progress');meter.max=g.total;meter.value=g.done;meter.setAttribute('aria-label',g.name+' completion');card.append(meter,btn('+ Add activity',()=>{open();$('form').elements.namedItem('project').value=g.name==='Unassigned'?'':g.name}));for(const x of g.activities){const row=el('div','','project-task');row.append(btn((x.done?'✓ ':'')+x.title+' · '+x.date,()=>open(x)));if(!x.done)row.append(btn('Complete',()=>change(complete(items,x.id),'Activity completed.')));if(x.checklist?.length)row.append(checklistNode(x));card.append(row)}panel.append(card)}}

function boardMove(id,target){try{const next=moveTask(items,id,target,complete);if(next!==items)change(next,'Moved to '+stageNames[target]+'.')}catch(e){status(e.message)}}function renderBoard(){const panel=$('board-panel');panel.hidden=view!=='board';if(panel.hidden)return;const select=$('board-project'),previous=select.value;select.replaceChildren(new Option('All projects',''));for(const name of [...new Set(items.map(x=>x.project).filter(Boolean))].sort())select.add(new Option(name,name));select.value=[...select.options].some(o=>o.value===previous)?previous:'';const groups=boardGroups(items,{project:select.value,query:$('board-search').value,priority:$('board-priority').value});const grid=$('board-grid');grid.replaceChildren();for(const g of groups){const col=el('section','','board-column');col.dataset.stage=g.key;const heading=el('h3',stageNames[g.key]+' · '+g.items.length);col.append(heading);if(g.key==='doing'&&g.items.length>5)col.append(el('p','Work in progress exceeds 5 tasks','board-warning'));if(g.key!=='done')col.append(btn('+ Add task',()=>{open();$('form').elements.namedItem('project').value=select.value;$('form').elements.namedItem('boardStage').value=g.key}));col.ondragover=e=>{e.preventDefault();e.dataTransfer.dropEffect='move'};col.ondrop=e=>{e.preventDefault();boardMove(e.dataTransfer.getData('text/plain'),g.key)};for(const x of g.items){const card=el('article','','board-card');card.dataset.priority=x.priority;card.draggable=true;card.ondragstart=e=>{e.dataTransfer.setData('text/plain',x.id);e.dataTransfer.effectAllowed='move'};card.append(btn(x.title,()=>open(x)),el('small',x.date+' · '+x.priority+(x.project?' · '+x.project:'')));if(!x.done&&x.date<dayKey())card.append(el('small','Overdue','board-warning'));if(x.tags?.length)card.append(el('small',x.tags.map(t=>'#'+t).join(' ')));if(x.checklist?.length)card.append(el('small',x.checklist.filter(s=>s.done).length+'/'+x.checklist.length+' steps'));const move=document.createElement('select');move.setAttribute('aria-label','Move '+x.title);for(const s of stages)move.add(new Option(stageNames[s],s));move.value=stage(x);move.onchange=()=>{boardMove(x.id,move.value);move.value=stage(items.find(a=>a.id===x.id)||x)};card.append(move);col.append(card)}grid.append(col)}}for(const id of ['board-project','board-priority'])$(id).onchange=renderBoard;$('board-search').oninput=renderBoard;

function timelineMove(id,date,time){const x=items.find(a=>a.id===id&&!a.done);if(!x)return;const next={...x,date,time,autoTime:false};delete next.anchorDay;if(conflicts(next,items)&&!confirm('This time overlaps another activity. Move anyway?'))return;change(items.map(a=>a.id===id?next:a),'Activity rescheduled.')}
function renderTimeline(){const panel=$('timeline-panel');panel.hidden=view!=='timeline';if(panel.hidden)return;const date=$('timeline-date').value||selected;$('timeline-date').value=date;const days=$('timeline-mode').value==='day'?[date]:weekDays(date);const start=minutes($('timeline-start').value),end=minutes($('timeline-end').value);const validWindow=start!==null&&end!==null&&start<end;const grid=$('timeline-grid');grid.replaceChildren();const hours=el('div','','timeline-hours');hours.append(el('strong','Time'));for(let h=0;h<24;h++)hours.append(el('div',clock(h*60)));grid.append(hours);const report=$('timeline-free');report.replaceChildren();for(const d of days){const col=el('section','','timeline-day');col.append(el('strong',d));const slots=el('div','','timeline-slots');for(let h=0;h<24;h++){const row=el('div','','timeline-hour');row.ondragover=e=>e.preventDefault();row.ondrop=e=>{e.preventDefault();const x=items.find(a=>a.id===e.dataTransfer.getData('text/plain'));if(x){const offset=(e.clientY-row.getBoundingClientRect().top)/row.clientHeight*60;timelineMove(x.id,d,clock(snap(h*60+offset,duration(x))))}};row.onclick=()=>{selected=d;open();$('form').elements.namedItem('time').value=clock(h*60)};slots.append(row)}const events=lanes(items,d);const count=Math.max(1,...events.map(x=>x.lane+1));for(const e of events){const x=items.find(a=>a.id===e.id);const b=btn(clock(e.start)+' '+x.title,()=>open(x));b.className='timeline-event'+(conflicts(x,items)?' clash':'');b.dataset.priority=x.priority;b.draggable=true;b.ondragstart=ev=>ev.dataTransfer.setData('text/plain',x.id);b.style.top=(e.start/1440*100)+'%';b.style.height=((e.end-e.start)/1440*100)+'%';b.style.left=(e.lane/count*100)+'%';b.style.width=(100/count)+'%';slots.append(b)}col.append(slots);grid.append(col);if(validWindow){const free=availability(items,d,start,end);const section=el('section','','free-day');section.append(el('strong',d+' · '+free.reduce((n,x)=>n+x.end-x.start,0)+' min free'));for(const s of free){const b=btn(clock(s.start)+'–'+clock(s.end),()=>{selected=d;open();$('form').elements.namedItem('time').value=clock(s.start);$('form').elements.namedItem('duration').value=Math.min(30,s.end-s.start)});if(s.end-s.start<5)b.disabled=true;section.append(b)}report.append(section)}}if(!validWindow)report.append(el('p','Choose valid working hours.'));const unscheduled=$('timeline-unscheduled');unscheduled.replaceChildren();for(const x of items.filter(x=>days.includes(x.date)&&!x.done&&!x.time)){const b=btn(x.date+' · '+x.title,()=>open(x));b.draggable=true;b.ondragstart=e=>e.dataTransfer.setData('text/plain',x.id);unscheduled.append(b)}}
for(const id of ['timeline-date','timeline-mode','timeline-start','timeline-end'])$(id).onchange=()=>{if(id==='timeline-date'&&$('timeline-date').value)selected=$('timeline-date').value;if(id==='timeline-start'||id==='timeline-end'){try{localStorage.setItem('planflow.timeline.hours',JSON.stringify([$ ('timeline-start').value,$('timeline-end').value]))}catch{}}renderTimeline()};try{const h=JSON.parse(localStorage.getItem('planflow.timeline.hours'));if(Array.isArray(h)&&h.length===2){$('timeline-start').value=h[0];$('timeline-end').value=h[1]}}catch{}$('timeline-today').onclick=()=>{$('timeline-date').value=selected=dayKey();renderTimeline()};for(const [id,n] of [['timeline-prev',-1],['timeline-next',1]])$(id).onclick=()=>{const d=new Date(($('timeline-date').value||dayKey())+'T12:00:00');d.setDate(d.getDate()+n*($('timeline-mode').value==='day'?1:7));$('timeline-date').value=selected=dayKey(d);renderTimeline()};
