import {icon} from './icons.js';
import {focusKey,emptyFocus,remaining,pause,resume,finish,report,validFocus} from './focus.js';import {duration} from './week.js';
const $=id=>document.getElementById(id);let state=emptyFocus(),failed=false,activities=[];function read(){try{const raw=localStorage.getItem(focusKey);const next=raw===null?emptyFocus():JSON.parse(raw);if(!validFocus(next))throw Error();state=next;failed=false}catch{failed=true;$('focus-status').textContent='Focus data unreadable. Import a valid backup to recover.'}}
function save(next,recover=false){if(failed&&!recover)return false;if(!validFocus(next))return false;try{localStorage.setItem(focusKey,JSON.stringify(next));state=next;failed=false;$('focus-status').textContent='';draw();return true}catch{$('focus-status').textContent='Focus data could not be saved.';return false}}
const fmt=ms=>{const s=Math.ceil(ms/1000);return String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0')};const mins=ms=>Math.round(ms/6000)/10;
function el(tag,text){const n=document.createElement(tag);n.textContent=text;return n}
function draw(){drawMiniTimer();const a=state.active;$('focus-clock').textContent=fmt(a?remaining(a):Number($('focus-minutes').value||25)*60000);$('focus-start').disabled=failed||!!a;$('focus-pause').disabled=failed||!a;$('focus-pause').textContent=a?.started===null?'Resume':'Pause';$('focus-finish').disabled=failed||!a;$('focus-discard').disabled=failed||!a;$('focus-current').textContent=a?a.title+' · '+a.mode:'Ready';const focus=state.sessions.filter(s=>s.mode==='focus');$('focus-summary').textContent=focus.length+' focus sessions · '+mins(focus.reduce((n,s)=>n+s.elapsed,0))+' minutes tracked';const history=$('focus-history');history.replaceChildren();for(const s of state.sessions.slice(-50).reverse())history.append(el('p',new Date(s.ended).toLocaleString()+' · '+s.title+' · '+mins(s.elapsed)+' min · '+s.mode));const reports=$('focus-report');reports.replaceChildren();for(const [name,ms] of report(state.sessions))reports.append(el('p',name+' — '+mins(ms)+' min'));const taskReport=$('focus-task-report');taskReport.replaceChildren();for(const x of activities){const actual=focus.filter(s=>s.taskId===x.id).reduce((n,s)=>n+s.elapsed,0);if(actual)taskReport.append(el('p',x.title+' — '+mins(actual)+' / '+duration(x)+' min estimated'))}}
export function renderFocus(items){activities=items;const select=$('focus-task'),old=select.value;select.replaceChildren(new Option('No linked activity',''));for(const x of items.filter(x=>!x.done))select.add(new Option(x.title,x.id));select.value=[...select.options].some(o=>o.value===old)?old:'';draw()}
read();$('focus-form').onsubmit=e=>{e.preventDefault();if(state.active||failed)return;const x=activities.find(x=>x.id===$('focus-task').value),mode=$('focus-mode').value,duration=Number($('focus-minutes').value)*60000;if(!Number.isInteger(duration)||duration<60000||duration>10800000)return;save({...state,active:{id:crypto.randomUUID(),taskId:mode==='focus'?x?.id||'':'',title:mode==='break'?'Break':x?.title||'Independent focus',project:mode==='focus'?x?.project||'':'',mode,duration,remaining:duration,started:Date.now()}})};$('focus-pause').onclick=()=>{const a=state.active;if(a)save({...state,active:a.started===null?resume(a):pause(a)})};$('focus-finish').onclick=()=>{if(state.active&&confirm('Finish and record elapsed time?'))save(finish(state))};$('focus-discard').onclick=()=>{if(confirm('Discard this session without recording time?'))save({...state,active:null})};$('focus-mode').onchange=()=>{$('focus-minutes').value=$('focus-mode').value==='break'?5:25;draw()};$('focus-minutes').oninput=draw;
setInterval(()=>{if(failed||!state.active)return;if(remaining(state.active)===0){if(save(finish(state)))$('focus-status').textContent='Session completed.'}else $('mini-time').textContent=$('focus-clock').textContent=fmt(remaining(state.active))},500);
$('focus-export').onclick=()=>{const url=URL.createObjectURL(new Blob([JSON.stringify({version:1,focus:state},null,2)],{type:'application/json'}));const a=el('a','');a.href=url;a.download='planflow-focus.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)};$('focus-import').onchange=async e=>{try{const file=e.target.files[0];if(!file)return;if(file.size>5000000)throw Error();const x=JSON.parse(await file.text());if(x.version!==1||!validFocus(x.focus))throw Error();if(confirm('Replace local focus history?'))save(x.focus,true)}catch{$('focus-status').textContent='Invalid focus backup.'}finally{e.target.value=''}};window.addEventListener('storage',e=>{if(e.key===focusKey||e.key===null){read();draw()}});

// Both controls operate on the same persisted timer and use the same ticker.
function drawMiniTimer() {
  const active = state.active;
  const running = active && active.started !== null;
  const control = $('mini-control');
  $('mini-time').textContent = active ? fmt(remaining(active)) : '25:00';
  $('mini-label').hidden = !active && !failed;
  $('mini-label').textContent = failed ? 'Open the focus timer to recover your history.' : active?.title || '';
  control.disabled = failed;
  control.replaceChildren(icon(running ? 'pause' : 'play'), running ? 'Pause' : active ? 'Resume' : 'Start');
}

$('mini-control').onclick = () => {
  if (state.active) {
    $('focus-pause').click();
    return;
  }
  $('focus-mode').value = 'focus';
  $('focus-minutes').value = 25;
  $('focus-task').value = '';
  $('focus-form').requestSubmit();
  if (!state.active) {
    $('mini-label').hidden = false;
    $('mini-label').textContent = $('focus-status').textContent;
  }
};
drawMiniTimer();
