export const goalsKey='planflow.goals.v1';
export function validDate(d){return typeof d==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(d)&&Number.isFinite(+new Date(d+'T12:00:00Z'))&&new Date(d+'T12:00:00Z').toISOString().slice(0,10)===d}
export function validGoals(rows){return Array.isArray(rows)&&rows.length<=250&&new Set(rows.map(g=>g?.id)).size===rows.length&&rows.every(g=>g&&typeof g.id==='string'&&g.id.length<=100&&typeof g.title==='string'&&g.title.trim()&&g.title.length<=120&&typeof g.unit==='string'&&g.unit.length<=24&&Number.isFinite(g.target)&&g.target>0&&g.target<=1e12&&Number.isFinite(g.current)&&g.current>=0&&g.current<=1e12&&validDate(g.created)&&(g.deadline===''||validDate(g.deadline))&&typeof g.project==='string'&&g.project.length<=100&&(g.tracking===undefined||g.tracking==="project"&&g.project.trim()&&Number.isInteger(g.target))&&Array.isArray(g.history)&&g.history.length<=5000&&g.history.every(h=>h&&validDate(h.date)&&Number.isFinite(h.value)&&h.value>=0&&h.value<=1e12)&&Array.isArray(g.milestones)&&g.milestones.length<=50&&g.milestones.every(m=>m&&typeof m.id==='string'&&typeof m.title==='string'&&m.title.trim()&&m.title.length<=150&&typeof m.done==='boolean'))}
export function progress(g){return Math.min(100,Math.max(0,100*g.current/g.target))}
export function updateValue(g,value,date){if(!Number.isFinite(value)||value<0||value>1e12||!validDate(date))throw Error('Invalid progress');return {...g,current:value,history:[...g.history,{date,value}].slice(-5000)}}
// Project mode derives a live count from the current snapshot. Reopening,
// undoing, transferring and syncing activities cannot double-count progress.
export function goalSummary(goals, activities, today) {
  const projects = new Map();
  for (const activity of activities) {
    if (!activity.project) continue;
    const counts = projects.get(activity.project) || {linked:0, linkedDone:0};
    counts.linked++;
    if (activity.done) counts.linkedDone++;
    projects.set(activity.project, counts);
  }
  return goals.map(goal => {
    const counts = projects.get(goal.project) || {linked:0, linkedDone:0};
    const current = goal.tracking === 'project' ? counts.linkedDone : goal.current;
    return {
      ...goal, ...counts, current,
      percent: progress({current, target:goal.target}),
      overdue: !!goal.deadline && goal.deadline < today && current < goal.target
    };
  });
}
