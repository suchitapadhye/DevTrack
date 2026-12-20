import { ArrowUpRight, CalendarDays, CheckSquare2, Clock3 } from 'lucide-react';
import { Link } from 'react-router-dom';

const statusLabel = { todo: 'To do', in_progress: 'In progress', completed: 'Completed' };
const dateLabel = (date) => new Date(date).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });

export function DashboardTaskList({ tasks, mode }) {
  const overdue = mode === 'deadline';
  if (!tasks.length) return <div className="rounded-xl bg-[#f8f9f7] px-4 py-7 text-center text-sm text-[#89948c]">{overdue ? 'No upcoming deadlines. You’re all caught up.' : 'No recent task updates yet.'}</div>;
  return <div className="divide-y divide-[#eef0ed]">{tasks.map((task) => {
    const isOverdue = task.dueDate && new Date(task.dueDate) < new Date() && task.status !== 'completed';
    return <Link key={task._id} to={`/tasks/${task._id}`} className="flex items-center gap-3 py-3 first:pt-0 last:pb-0"><span className={`grid h-9 w-9 shrink-0 place-items-center rounded-xl ${task.status === 'completed' ? 'bg-[#e7f2ed] text-forest' : 'bg-[#f0f2ef] text-[#7b8980]'}`}>{overdue ? (isOverdue ? <Clock3 size={16} /> : <CalendarDays size={16} />) : <CheckSquare2 size={16} />}</span><span className="min-w-0 flex-1"><span className="block truncate text-xs font-semibold text-ink">{task.title}</span><span className="mt-1 block truncate text-[10px] text-[#929c95]">{task.project?.name || 'Project'}{overdue ? ` · ${statusLabel[task.status]} · ${task.priority} priority` : task.assignedTo?.name ? ` · ${task.assignedTo.name}` : ` · ${statusLabel[task.status]}`}</span></span>{overdue ? <span className={`shrink-0 text-[11px] font-semibold ${isOverdue ? 'text-[#b7655c]' : 'text-[#87928a]'}`}>{isOverdue ? 'Overdue · ' : ''}{dateLabel(task.dueDate)}</span> : <ArrowUpRight size={14} className="shrink-0 text-[#a3ada5]" />}</Link>;
  })}</div>;
}
