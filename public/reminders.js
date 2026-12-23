// Reminder times. Untimed activities are treated as 09:00.
export const UNTIMED='09:00';
export const hasReminder=x=>x.remind!==undefined&&x.remind!==''&&Number.isFinite(Number(x.remind));
export function fireAt(x){return new Date(x.date+'T'+(x.time||UNTIMED)+':00').getTime()-Number(x.remind)*60000}
export const reminderKey=x=>[x.id,x.date,x.time||'',x.remind].join('|');
// Due now, not yet shown, and no more than 12 hours late.
export function dueReminders(items,now,shown){return items.filter(x=>!x.done&&hasReminder(x)&&!shown.includes(reminderKey(x))&&fireAt(x)<=now&&now-fireAt(x)<43200000)}
