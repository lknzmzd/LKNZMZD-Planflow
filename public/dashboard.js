import {dayKey} from './core.js';
import {duration,weekDays} from './week.js';
import {shift} from './habits.js';

export const views = {
  today: 'My day', day: 'Day', month: 'Calendar', week: 'Calendar', timeline: 'Calendar',
  upcoming: 'Upcoming', overdue: 'Overdue', all: 'All activities', projects: 'Projects',
  board: 'Kanban board', focus: 'Focus timer', habits: 'Habits', goals: 'Goals',
  shifts: 'Shift roster', analytics: 'Insights'
};

export const templates = [
  {icon: 'goal', title: 'Deep work', category: 'Work', duration: 60},
  {icon: 'leaf', title: 'Take a walk', category: 'Personal', duration: 20},
  {icon: 'list', title: 'Weekly review', category: 'Personal', duration: 30, repeat: 'weekly',
    steps: ['Review unfinished activities', 'Check goal progress', 'Choose next week’s priorities']}
];

export function agendaItems(items, view, date, today = dayKey()) {
  switch (view) {
    case 'all': return items;
    case 'week': {
      const days = new Set(weekDays(date));
      return items.filter(x => days.has(x.date));
    }
    case 'upcoming': return items.filter(x => x.date >= today && !x.done);
    case 'overdue': return items.filter(x => x.date < today && !x.done);
    default: return items.filter(x => x.date === date);
  }
}

export function matchesQuery(x, query) {
  return [x.title, x.project, x.category, x.notes, x.date, ...(x.tags || [])]
    .join(' ').toLowerCase().includes(query.trim().toLowerCase());
}

export function daySummary(rows) {
  if (!rows.length) return 'Your day is open. What would you like to plan?';
  const open = rows.filter(x => !x.done);
  if (!open.length) return 'All done for the day.';
  const total = open.reduce((sum, x) => sum + duration(x), 0);
  const time = [Math.floor(total / 60) ? Math.floor(total / 60) + 'h' : '', total % 60 ? total % 60 + 'm' : ''].filter(Boolean).join(' ');
  return open.length + (open.length === 1 ? ' activity' : ' activities') + ' left · ' + time + ' planned';
}

// Complete Monday–Sunday rows, including clickable dates across month boundaries.
export function calendarDays(month) {
  const first = new Date(month.getFullYear(), month.getMonth(), 1, 12);
  const count = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  const offset = (first.getDay() + 6) % 7;
  return Array.from({length: Math.ceil((count + offset) / 7) * 7}, (_, i) =>
    shift(dayKey(first), i - offset));
}

export function greeting(date, name = '', now = new Date()) {
  const d = new Date(date + 'T12:00:00');
  if (date !== dayKey(now)) {
    return d.toLocaleDateString('en', {weekday: 'long'});
  }
  const time = now.getHours() < 12 ? 'morning' : now.getHours() < 18 ? 'afternoon' : 'evening';
  return 'Good ' + time + (name ? ', ' + name : '');
}
