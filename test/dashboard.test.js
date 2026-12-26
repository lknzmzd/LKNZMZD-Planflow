import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {agendaItems, calendarDays, daySummary, greeting, matchesQuery, templates, views} from '../public/dashboard.js';
import {valid, complete} from '../public/core.js';
import {goalSummary, validGoals} from '../public/goals.js';
import {weekDays} from '../public/week.js';
import {shift} from '../public/habits.js';

const date = '2026-12-27';
const now = new Date(date + 'T09:00:00');
const task = {id:'x', title:'Sketch', category:'Personal', date, type:'task', priority:'normal', done:false, repeat:'none'};
const week = [
  {...task,id:'old',date:'2026-12-10'},
  {...task,id:'mon',date:'2026-12-21',duration:45},
  task,
  {...task,id:'completed',done:true},
  {...task,id:'next',date:'2026-12-28',duration:120}
];

test('day, week, upcoming and overdue use the correct date boundaries', () => {
  const ids = view => agendaItems(week,view,date,date).map(x => x.id);
  assert.deepEqual(ids('today'),['x','completed']);
  assert.deepEqual(ids('week'),['mon','x','completed']);
  assert.deepEqual(ids('upcoming'),['x','next']);
  assert.deepEqual(ids('overdue'),['old','mon']);
  assert.deepEqual(ids('all'),week.map(x => x.id));
  assert.deepEqual(agendaItems(week,'day','2026-12-28',date),[week[4]]);
});

test('calendar fills whole local weeks across leap years, year ends and daylight saving', () => {
  for (const [year,month] of [[2024,1],[2026,2],[2026,9],[2026,11],[2027,1],[2027,4]]) {
    const days = calendarDays(new Date(year,month,23));
    assert.ok([28,35,42].includes(days.length));
    assert.equal(days[0],weekDays(days[0])[0]);
    assert.equal(days.at(-1),weekDays(days.at(-1))[6]);
    assert.equal(days.filter(d => Number(d.slice(5,7)) === month+1).length,new Date(year,month+1,0).getDate());
    days.slice(1).forEach((d,i) => assert.equal(d,shift(days[i],1)));
  }
  assert.ok(calendarDays(new Date(2024,1,1)).includes('2024-02-29'));
  assert.ok(calendarDays(now).includes('2027-01-03'));
});

test('daily header counts unfinished work and preserves the 30-minute default', () => {
  assert.match(daySummary([]),/open/);
  assert.equal(daySummary([task]),'1 activity left · 30m planned');
  assert.equal(daySummary([task,week[1],week[3]]),'2 activities left · 1h 15m planned');
  assert.equal(daySummary([week[3]]),'All done for the day.');
  assert.equal(daySummary([week[4]]),'1 activity left · 2h planned');
  assert.equal(greeting(date,'',now),'Good morning');
  assert.equal(greeting(date,'Avery',new Date(date+'T12:00:00')),'Good afternoon, Avery');
  assert.equal(greeting(date,'Avery',new Date(date+'T18:00:00')),'Good evening, Avery');
  assert.equal(greeting('2026-12-28','Avery',now),'Monday');
});

test('searches title, project, date, notes, tags and category across legacy records', () => {
  const record = {...task, project:'Studio', notes:'Send samples', tags:['prep']};
  for (const token of [' skEtch ','Studio','12-27','SAMples','PREP','personal']) assert.ok(matchesQuery(record,token));
  assert.equal(matchesQuery(task,'Studio'),false);
  assert.ok(matchesQuery(task,''));
});

test('templates produce valid activities and recurring reviews reset checklist state', () => {
  for (const t of templates) {
    const row = {...task,title:t.title,category:t.category,duration:t.duration,repeat:t.repeat || 'none',
      checklist:t.steps?.map(title => ({title,done:true}))};
    assert.ok(valid(row));
    if (t.repeat) {
      const [,next] = complete([row],task.id);
      assert.equal(next.date,'2027-01-03');
      assert.ok(next.checklist.length);
      assert.ok(next.checklist.every(step => !step.done));
    }
  }
});

const manual = {id:'a',title:'Deliver',project:'Studio',target:2,current:1,unit:'tasks',created:'2026-12-01',
  deadline:'2026-12-15',history:[{date:'2026-12-01',value:1}],milestones:[]};
const tracked = {...manual,id:'b',tracking:'project',current:0,history:[]};
test('automatic goals follow the current project snapshot without mutating manual data', () => {
  const goals = [manual,tracked];
  const saved = JSON.stringify(goals);
  const items = [{...task,project:'Studio'}, {...task,id:'y',project:'Studio',done:true}, {...task,id:'z',project:'Other',done:true}];
  const completed = complete(items,'x');
  const [a,b] = goalSummary(goals,completed,date);
  assert.equal(a.current,1);
  assert.equal(a.overdue,true);
  assert.equal(b.current,2);
  assert.equal(b.percent,100);
  assert.equal(b.overdue,false);
  assert.deepEqual(goalSummary(goals,completed,date),[a,b]);
  assert.equal(goalSummary(goals,items,date)[1].current,1);
  assert.equal(goalSummary(goals,[],date)[1].current,0);
  assert.equal(JSON.stringify(goals),saved);
});

test('legacy goals remain valid and automatic tracking requires a named project and integer target', () => {
  assert.ok(validGoals([manual,tracked]));
  for (const override of [{project:'   '},{tracking:'unknown'},{target:1.5}]) {
    assert.equal(validGoals([{...tracked,...override}]),false);
  }
});

test('workspace has unique controls, reachable views and precaches every bundled resource', async () => {
  const text = path => readFile('public/'+path,'utf8');
  const html = await text('index.html');
  const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map(m => m[1]);
  assert.equal(ids.length,new Set(ids).size);
  for (const key of Object.keys(views).filter(k => k !== 'day')) assert.ok(html.includes('data-view="'+key+'"'),key);
  const assets = new Set((await text('sw.js')).match(/ASSETS=\[([^\]]+)\]/)[1].match(/'[^']+'/g).map(s => s.slice(1,-1)));
  for (const [,path] of html.matchAll(/(?:src|href)="([^"#:.]+(?:\.[^"]+)?)"/g)) assert.ok(assets.has(path),path);
  for (const path of [...assets].filter(p => /\.(css|js)$/.test(p))) {
    const src = await text(path);
    for (const [,resource] of src.matchAll(/(?:url\(|from ['"]\.\/)([^'")]+)/g)) assert.ok(assets.has(resource),resource);
    for (const [,id] of src.matchAll(/\$\('([^']+)'\)/g)) assert.ok(ids.includes(id),path+' needs #'+id);
  }
});
