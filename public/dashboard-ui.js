import {dayKey} from './core.js';
import {shift} from './habits.js';
import {renderDailyHabits} from './habit-ui.js';
import {syncOn} from './cloud.js';
import {icon,installIcons} from './icons.js';
import {agendaItems, calendarDays, daySummary, greeting, matchesQuery, templates, views} from './dashboard.js';

const $ = id => document.getElementById(id);
const all = selector => document.querySelectorAll(selector);
const read = key => { try { return localStorage.getItem('planflow.' + key) || ''; } catch { return ''; } };
function remember(key, value) {
  try { localStorage.setItem('planflow.' + key, value); }
  catch { $('status').textContent = 'This preference could not be saved.'; }
}
function node(tag, text) {
  const n = document.createElement(tag);
  n.textContent = text;
  return n;
}
function appearance(dark) {
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  document.querySelector('meta[name=theme-color]').content = dark ? '#141e20' : '#f7f8f5';
  const button = $('theme-toggle');
  button.replaceChildren(icon(dark ? 'sun' : 'moon'));
  button.title = dark ? 'Use light theme' : 'Use dark theme';
  button.setAttribute('aria-label', button.title);
}

function bindSidebar() {
  const drawer = $('drawer');
  const sidebar = $('sidebar');
  const small = matchMedia('(max-width: 860px)');
  const collapse = hidden => {
    document.body.classList.toggle('collapsed', hidden);
    $('collapse').setAttribute('aria-expanded', String(!hidden));
  };
  collapse(read('collapsed') === 'yes');
  $('collapse').onclick = () => {
    const hidden = !document.body.classList.contains('collapsed');
    collapse(hidden);
    remember('collapsed', hidden ? 'yes' : 'no');
  };
  for (const button of all('[data-action="menu"]')) {
    button.onclick = () => {
      drawer.append(sidebar);
      drawer.showModal();
      $('close-drawer').focus();
    };
  }
  $('close-drawer').onclick = () => drawer.close();
  drawer.addEventListener('close', () => drawer.before(sidebar));
  small.addEventListener('change', () => drawer.close());
  for (const button of all('[data-action="settings"]')) {
    button.onclick = () => {
      drawer.close();
      $('display-name').value = read('name');
      $('settings').showModal();
    };
  }
}

// The palette stores callbacks only while open. Always resolve an activity again
// by ID when invoked, since sync or another tab can replace the list.
function bindCommands({getItems, navigate, edit}) {
  const modal = $('commands'), input = $('lookup'), list = $('matches');
  const actions = [
    ['plus','New activity', () => edit()],
    ['spark','Plan my day', () => $('intel-open').click()],
    ...Array.from(all('#sidebar nav button, #calendar-tabs button:not([data-view="month"])'),
      button => [button.dataset.icon, ({week:'Week',timeline:'Timeline'})[button.dataset.view] || views[button.dataset.view], () => navigate(button.dataset.view)]),
    ['settings','Settings & data', () => document.querySelector('[data-action=settings]').click()],
    ['moon','Toggle appearance', () => $('theme-toggle').click()]
  ];
  let index = 0;
  const select = i => {
    if (!list.children.length) return;
    index = (i + list.children.length) % list.children.length;
    Array.from(list.children).forEach((option, j) => option.setAttribute('aria-selected', String(index === j)));
    input.setAttribute('aria-activedescendant', list.children[index].id);
    list.children[index].scrollIntoView({block:'nearest'});
  };
  function add(symbol, label, hint, run) {
    const row = node('button','');
    row.tabIndex = -1;
    row.id = 'match-' + list.children.length;
    row.setAttribute('role','option');
    row.append(icon(symbol), node('span', label), node('small', hint));
    row.onclick = () => { modal.close(); run(); };
    list.append(row);
  }
  function search() {
    const q = input.value.trim().toLowerCase();
    list.replaceChildren();
    const rows = getItems().filter(x => matchesQuery(x,q))
      .sort((a,b) => Number(a.done) - Number(b.done) || a.date.localeCompare(b.date));
    const show = () => rows.slice(0,20).forEach(x => add(x.done ? 'done' : 'calendar', x.title, x.date, () => {
      const current = getItems().find(item => item.id === x.id);
      if (current) edit(current);
      else $('status').textContent = 'That activity is no longer available.';
    }));
    if (q) show();
    for (const [symbol, label, run] of actions) {
      if (label.toLowerCase().includes(q)) add(symbol,label,'',run);
    }
    if (!q) show();
    else if (!list.children.length) add('plus', 'Create “' + input.value.trim() + '”', '', () => edit({title:input.value.trim().slice(0,200)}));
    select(0);
  }
  const open = () => {
    if ($('drawer').open) $('drawer').close();
    if (document.querySelector('dialog[open]')) return;
    input.value = '';
    modal.showModal();
    search();
  };
  for (const b of all('[data-action=commands]')) b.onclick = open;
  if (/Mac|iPhone|iPad/.test(navigator.platform)) $('shortcut').textContent = '⌘ K';
  document.addEventListener('keydown', e => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      if (modal.open) modal.close(); else open();
    }
  });
  input.oninput = search;
  input.onkeydown = e => {
    if (!['ArrowDown','ArrowUp','Enter'].includes(e.key) || e.isComposing) return;
    e.preventDefault();
    if (e.key === 'Enter') list.children[index]?.click();
    else select(index + (e.key === 'ArrowUp' ? -1 : 1));
  };
  modal.onclose = () => list.replaceChildren();
}

export function startDashboard(app) {
  installIcons();
  appearance(read('theme') === 'dark');
  bindSidebar();
  bindCommands(app);
  $('theme-toggle').onclick = () => {
    appearance(document.documentElement.dataset.theme !== 'dark');
    remember('theme', document.documentElement.dataset.theme);
  };
  $('profile').onsubmit = e => {
    e.preventDefault();
    remember('name', $('display-name').value.trim());
    $('settings').close();
    app.render();
  };
  for (const button of all('button[data-view]')) {
    button.onclick = () => {
      $('drawer').close();
      app.navigate(button.dataset.view);
    };
  }
  for (const button of all('[data-dismiss]')) button.onclick = () => button.closest('dialog').close();
  for (const dialog of all('dialog')) {
    dialog.addEventListener('click', e => {
      if (e.target !== dialog) return;
      const r = dialog.getBoundingClientRect();
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) dialog.close();
    });
  }
  for (const b of all('[data-action=new]')) b.onclick = () => app.edit();
  for (const [id,delta] of [['day-prev',-1],['day-next',1]]) {
    $(id).onclick = () => app.navigate('day', shift(app.date(), delta));
  }
  for (const [button,panel] of [['filters-toggle','filters'],['quick-help','quick-tips']]) {
    $(button).onclick = () => {
      $(panel).hidden = !$(panel).hidden;
      $(button).setAttribute('aria-expanded', String(!$(panel).hidden));
    };
  }
  $('mobile-plan').onclick = () => $('intel-open').click();
  $('undo-close').onclick = () => { $('undo').hidden = true; };
  $('filter-reset-empty').onclick = () => $('filter-reset').click();
  for (const button of all('[data-state]')) {
    button.onclick = () => {
      $('filter-state').value = button.dataset.state;
      app.render();
    };
  }
  for (const {icon: symbol, steps, ...draft} of templates) {
    const button = node('button','');
    const label = node('span', draft.title);
    label.append(node('small', draft.duration + ' min'));
    button.append(icon(symbol), label, icon('plus'));
    button.onclick = () => app.edit({...draft, checklist: steps?.map(title => ({title,done:false}))});
    $('templates').append(button);
  }
  window.addEventListener('storage', e => {
    if (e.key === 'planflow.name' || e.key === 'planflow.sync.on') app.render();
    if (e.key === 'planflow.theme') appearance(read('theme') === 'dark');
  });
}

function renderMonth(items, month, selected, expanded, navigate) {
  const today = dayKey();
  const byDay = new Map();
  for (const item of items) {
    if (item.done) continue;
    if (!byDay.has(item.date)) byDay.set(item.date, []);
    byDay.get(item.date).push(item);
  }
  $('month').textContent = month.toLocaleDateString('en',{month:'long',year:'numeric'});
  const grid = $('calendar');
  grid.replaceChildren();
  for (const name of ['Mon','Tue','Wed','Thu','Fri','Sat','Sun']) grid.append(node('small', name));
  for (const date of calendarDays(month)) {
    const b = node('button','');
    b.append(node('span', Number(date.slice(-2))));
    b.onclick = () => navigate('day',date);
    if (date === today) b.setAttribute('aria-current','date');
    b.classList.toggle('other', Number(date.slice(5,7)) !== month.getMonth() + 1);
    b.classList.toggle('selected', date === selected);
    const rows = byDay.get(date) || [];
    b.classList.toggle('scheduled', !!rows.length);
    b.setAttribute('aria-label', date + ', ' + rows.length + ' pending activities');
    if (expanded) {
      for (const x of rows.slice(0,3)) {
        const name = node('span',(x.time ? x.time + ' ' : '') + x.title);
        name.className = 'month-event';
        b.append(name);
      }
      if (rows.length > 3) b.append(node('small','+' + (rows.length - 3) + ' more'));
    }
    grid.append(b);
  }
}

export function drawDashboard({view, items, selected, month, navigate}) {
  const today = dayKey();
  const daily = ['today','day'].includes(view);
  const calendar = ['week','month','timeline'].includes(view);
  const list = daily || ['all','week','upcoming','overdue'].includes(view);
  const current = daily ? 'today' : calendar ? 'month' : view;
  const name = read('name').slice(0,32);
  $('heading').textContent = views[view];
  document.title = views[view] + ' · Planflow';
  $('date-steps').hidden = !daily;
  $('back-today').hidden = selected === today;
  $('calendar-tabs').hidden = !calendar;
  $('planner').hidden = !(list || view === 'month');
  document.querySelector('.agenda-stack').hidden = !list;
  $('welcome').hidden = !daily;
  $('due-count').textContent = items.filter(x => !x.done && x.date === today).length || '';
  $('late-count').textContent = items.filter(x => !x.done && x.date < today).length || '';
  $('profile-name').textContent = name || 'Personal space';
  $('space-mode').textContent = syncOn() ? 'Sync enabled' : 'Local workspace';
  const planLabel = view === 'day' ? 'Plan this day' : 'Plan my day';
  for (const id of ['intel-open','mobile-plan','plan-heading']) $(id).lastChild.textContent = planLabel;
  $('project-options').replaceChildren(...Array.from(new Set(items.map(x => x.project).filter(Boolean)), p => new Option(p,p)));
  for (const button of all('button[data-view]')) {
    const target = button.closest('#calendar-tabs') ? view : current;
    const active = target === button.dataset.view;
    button.classList.toggle('active',active);
    if (active) button.setAttribute('aria-current','page');
    else button.removeAttribute('aria-current');
  }
  if (daily) {
    const d = new Date(selected + 'T12:00:00');
    const format = {month:'long', day:'numeric',year:'numeric'};
    if (selected === today) format.weekday = 'long';
    $('date-label').textContent = d.toLocaleDateString('en-US',format);
    $('greeting').textContent = greeting(selected,name);
    $('day-summary').textContent = daySummary(agendaItems(items,view,selected,today));
    if (selected === today) renderDailyHabits();
    else $('daily-habits').hidden = true;
  }
  if (list || view === 'month') renderMonth(items,month,selected,view === 'month',navigate);
  if (list) {
    $('agenda-title').textContent = daily ? 'Agenda' : view === 'week' ? 'Week agenda' : 'Activities';
    $('status-tabs').hidden = view === 'overdue' || view === 'upcoming';
    $('filters-toggle').classList.toggle('filtered', ['search','filter-category','filter-priority','filter-type'].some(id => $(id).value));
    for (const button of all('[data-state]')) button.setAttribute('aria-pressed',String(button.dataset.state === $('filter-state').value));
  }
  return list;
}
