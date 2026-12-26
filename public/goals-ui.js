import {goalsKey, validGoals, updateValue, goalSummary} from './goals.js';
import {dayKey} from './core.js';

const $ = id => document.getElementById(id);
let goals = [], activities = [], failed = false;

function el(tag, text) {
  const n = document.createElement(tag);
  n.textContent = text;
  return n;
}
function button(label, fn) {
  const b = el('button',label);
  b.type = 'button';
  b.onclick = fn;
  return b;
}
function status(message) { $('goal-status').textContent = message; }

function read() {
  try {
    const raw = localStorage.getItem(goalsKey);
    const next = raw === null ? [] : JSON.parse(raw);
    if (!validGoals(next)) throw Error();
    goals = next;
    failed = false;
    status('');
  } catch {
    goals = [];
    failed = true;
    status('Goals storage unreadable. Import a valid backup to recover.');
  }
}
function save(next, recover = false) {
  if (failed && !recover) return false;
  if (!validGoals(next)) {
    status('Check the goal details and limits.');
    return false;
  }
  try {
    localStorage.setItem(goalsKey, JSON.stringify(next));
  } catch {
    status('Unable to save goals.');
    return false;
  }
  goals = next;
  failed = false;
  status('');
  draw();
  return true;
}

function editRow(placeholder, submit, value) {
  const form = el('form','');
  form.className = 'goal-change';
  const field = el('input','');
  field.required = true;
  field.placeholder = placeholder;
  field.setAttribute('aria-label',placeholder);
  if (value !== undefined) {
    field.type = 'number';
    field.min = '0';
    field.max = '1000000000000';
    field.step = 'any';
    field.value = value;
  } else field.maxLength = 150;
  const cancel = button('Cancel', () => { form.hidden = true; });
  form.append(field, el('button','Save'), cancel);
  form.onsubmit = e => {
    e.preventDefault();
    if (field.value.trim()) submit(field.value.trim());
  };
  form.hidden = true;
  return form;
}

function goalCard(g) {
  const automatic = g.tracking === 'project';
  const card = el('article','');
  card.className = 'goal-card';
  const unit = automatic ? 'activities' : g.unit;
  card.append(el('h3',g.title), el('p',g.current + ' / ' + g.target + ' ' + unit + ' · ' + g.percent.toFixed(1) + '%'));
  const bar = el('progress','');
  bar.max = 100;
  bar.value = g.percent;
  bar.setAttribute('aria-label',g.title + ' progress');
  card.append(bar);
  if (g.deadline) card.append(el('p',(g.overdue ? 'Overdue · ' : 'Deadline · ') + g.deadline));
  if (g.project) card.append(el('p',(automatic ? 'Automatic · ' : 'Linked project · ') + g.project + ' · ' + g.linkedDone + '/' + g.linked + ' activities completed'));

  const change = fn => save(goals.map(x => x.id === g.id ? fn(x) : x));
  const controls = el('div','');
  controls.className = 'goal-controls';
  function editor(label, form) {
    controls.append(button(label, () => {
      for (const other of card.querySelectorAll('form')) other.hidden = other !== form;
      form.querySelector('input').focus();
    }));
    card.append(form);
  }
  card.append(controls);
  if (!automatic) editor('Update progress',editRow('Current progress',
    value => change(x => updateValue(x,Number(value),dayKey())),g.current));
  if (g.milestones.length < 50) editor('Add milestone',editRow('Milestone name',
    title => change(x => ({...x, milestones:[...x.milestones,{id:crypto.randomUUID(),title,done:false}]}))));
  controls.append(button('Delete goal', () => {
    if (confirm('Delete this goal and its history?')) save(goals.filter(x => x.id !== g.id));
  }));
  for (const m of g.milestones) {
    const label = el('label','');
    const cb = el('input','');
    cb.type = 'checkbox';
    cb.checked = m.done;
    cb.onchange = () => {
      if (!change(x => ({...x,milestones:x.milestones.map(y => y.id === m.id ? {...y,done:cb.checked} : y)}))) cb.checked = m.done;
    };
    label.append(cb,document.createTextNode(m.title));
    card.append(label);
  }
  if (!automatic) {
    const history = el('details','');
    history.append(el('summary','Progress history (' + g.history.length + ')'));
    for (const h of g.history.slice(-30).reverse()) history.append(el('p',h.date + ' · ' + h.value + ' ' + g.unit));
    card.append(history);
  }
  return card;
}

function draw() {
  const rows = goalSummary(goals,activities,dayKey());
  $('goal-summary').textContent = rows.length + ' goals · ' + rows.filter(g => g.percent >= 100).length + ' achieved · ' + rows.filter(g => g.overdue).length + ' overdue';
  $('goal-list').replaceChildren(...rows.map(goalCard));
  if (!goals.length && !failed) $('goal-list').append(el('p','Create a measurable goal to begin.'));
}

export function renderGoals(items) {
  activities = items;
  draw();
}

function updateMode() {
  const tracking = $('goal-tracking').checked;
  $('goal-project').required = tracking;
  $('goal-unit').disabled = $('goal-current').disabled = tracking;
  $('goal-target').min = tracking ? '1' : '.01';
  $('goal-target').step = tracking ? '1' : 'any';
}
$('goal-tracking').onchange = updateMode;
$('goal-form').onsubmit = e => {
  e.preventDefault();
  const automatic = $('goal-tracking').checked;
  const project = $('goal-project').value.trim();
  if (automatic && !project) return status('Choose a linked project.');
  const current = automatic ? 0 : Number($('goal-current').value);
  const created = dayKey();
  const goal = {
    id:crypto.randomUUID(), title:$('goal-title').value.trim(),
    unit:automatic ? 'activities' : $('goal-unit').value.trim(),
    target:Number($('goal-target').value), current, created,
    deadline:$('goal-deadline').value, project, milestones:[],
    ...(automatic ? {tracking:'project',history:[]} : {history:[{date:created,value:current}]})
  };
  if (save([...goals,goal])) {
    e.target.reset();
    updateMode();
  }
};
$('goal-export').onclick = () => {
  const url = URL.createObjectURL(new Blob([JSON.stringify({version:1,goals},null,2)],{type:'application/json'}));
  const a = el('a','');
  a.href = url;
  a.download = 'planflow-goals.json';
  a.click();
  setTimeout(() => URL.revokeObjectURL(url),1000);
};
$('goal-import').onchange = async e => {
  try {
    const file = e.target.files[0];
    if (!file) return;
    if (file.size > 5000000) throw Error();
    const x = JSON.parse(await file.text());
    if (x.version !== 1 || !validGoals(x.goals)) throw Error();
    if (confirm('Replace local goals and progress history?')) save(x.goals,true);
  } catch { status('Invalid goals backup.'); }
  finally { e.target.value = ''; }
};
window.addEventListener('storage',e => {
  if (e.key === goalsKey || e.key === null) { read(); draw(); }
});
read();
updateMode();
