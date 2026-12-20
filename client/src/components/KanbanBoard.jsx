import { useCallback, useEffect, useState } from 'react';
import { CalendarDays, CircleUserRound, Plus, RefreshCw } from 'lucide-react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { apiMessage } from '../services/api.js';
import { taskService } from '../services/taskService.js';

const columns = [{ id: 'todo', label: 'To Do', tone: 'bg-[#f0f2ef] text-[#78857c]' }, { id: 'in_progress', label: 'In Progress', tone: 'bg-[#edf0fb] text-[#586b9d]' }, { id: 'completed', label: 'Completed', tone: 'bg-[#e7f2ed] text-forest' }];
const dateLabel = (date) => date ? new Date(date).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }) : 'No due date';
const idOf = (value) => value?._id || value?.id || value;

async function getBoardTasks(projectId, assignedTo) {
  const first = await taskService.list(projectId, { assignedTo: assignedTo || undefined, sortBy: 'updatedAt', order: 'desc', page: 1, limit: 100 });
  if (first.pagination.pages <= 1) return first.tasks;
  const remaining = await Promise.all(Array.from({ length: first.pagination.pages - 1 }, (_, index) => taskService.list(projectId, { assignedTo: assignedTo || undefined, sortBy: 'updatedAt', order: 'desc', page: index + 2, limit: 100 })));
  return [...first.tasks, ...remaining.flatMap((result) => result.tasks)];
}

function KanbanCard({ task, projectOwnerId, userId, onStatusChange, pending }) {
  const mayChange = projectOwnerId === userId || idOf(task.createdBy) === userId || idOf(task.assignedTo) === userId;
  const priorityClass = task.priority === 'high' ? 'bg-[#fae9e7] text-[#a65f56]' : task.priority === 'medium' ? 'bg-[#f7f0e2] text-[#8d713c]' : 'bg-[#e8f1eb] text-[#547a62]';
  const overdue = task.dueDate && new Date(task.dueDate) < new Date() && task.status !== 'completed';
  return <article className="rounded-xl border border-[#e9ece8] bg-white p-3.5 shadow-[0_4px_14px_rgba(24,44,36,.025)]"><Link to={`/tasks/${task._id}`} className="block"><h4 className="text-xs font-semibold leading-5 text-ink hover:text-forest">{task.title}</h4><div className="mt-3 flex items-center justify-between gap-2"><span className={`rounded-full px-2 py-1 text-[9px] font-bold uppercase tracking-wide ${priorityClass}`}>{task.priority}</span><span className={`inline-flex items-center gap-1 text-[10px] ${overdue ? 'font-semibold text-[#b7655c]' : 'text-[#89948c]'}`}><CalendarDays size={12} />{overdue ? 'Overdue · ' : ''}{dateLabel(task.dueDate)}</span></div><p className="mt-3 flex items-center gap-1.5 truncate text-[10px] text-[#89948c]"><CircleUserRound size={13} />{task.assignedTo?.name || 'Unassigned'}</p></Link><label className="mt-3 block border-t border-[#f0f2ef] pt-3"><span className="sr-only">Change status for {task.title}</span><select className="field min-h-9 bg-[#fafbf9] text-[11px]" disabled={!mayChange || pending} value={task.status} onChange={(event) => onStatusChange(task, event.target.value)}><option value="todo">Move to To Do</option><option value="in_progress">Move to In Progress</option><option value="completed">Move to Completed</option></select></label></article>;
}

export default function KanbanBoard({ projectId, projectOwnerId, userId }) {
  const [tasks, setTasks] = useState([]);
  const [assignedOnly, setAssignedOnly] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [pendingIds, setPendingIds] = useState([]);
  const load = useCallback(async () => {
    setLoading(true); setError('');
    try { setTasks(await getBoardTasks(projectId, assignedOnly ? userId : null)); }
    catch (failure) { setError(apiMessage(failure)); }
    finally { setLoading(false); }
  }, [projectId, assignedOnly, userId]);
  useEffect(() => { load(); }, [load]);
  const updateStatus = async (task, status) => {
    setPendingIds((current) => [...current, task._id]);
    try {
      const updated = await taskService.updateStatus(task._id, status);
      setTasks((current) => current.map((item) => item._id === updated._id ? updated : item));
      toast.success('Task moved');
    } catch (failure) { toast.error(apiMessage(failure)); }
    finally { setPendingIds((current) => current.filter((id) => id !== task._id)); }
  };
  return <section className="mt-7"><div className="mb-4 flex flex-wrap items-center justify-between gap-3"><label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-[#e3e8e3] bg-white px-3 py-2 text-xs font-semibold text-[#647168]"><input className="accent-[#1b5948]" type="checkbox" checked={assignedOnly} onChange={(event) => setAssignedOnly(event.target.checked)} /> Assigned to me</label><Link to={`/projects/${projectId}/tasks/new`} className="primary-button"><Plus size={15} /> Add task</Link></div>{error && <div role="alert" className="mb-4 flex items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"><span>{error}</span><button onClick={load} className="secondary-button min-h-9 gap-2"><RefreshCw size={14} /> Retry</button></div>}{loading ? <div className="grid gap-3 lg:grid-cols-3">{columns.map((column) => <div key={column.id} className="h-72 animate-pulse rounded-2xl bg-white" />)}</div> : <div className="grid items-start gap-3 lg:grid-cols-3">{columns.map((column) => { const columnTasks = tasks.filter((task) => task.status === column.id); return <section key={column.id} className="kanban-column"><header className="mb-3 flex items-center justify-between"><span className="flex items-center gap-2 text-xs font-bold text-ink"><span className={`rounded-full px-2.5 py-1 ${column.tone}`}>{column.label}</span><span className="text-[10px] text-[#9aa49d]">{columnTasks.length}</span></span></header>{columnTasks.length ? <div className="grid gap-2.5">{columnTasks.map((task) => <KanbanCard key={task._id} task={task} projectOwnerId={projectOwnerId} userId={userId} pending={pendingIds.includes(task._id)} onStatusChange={updateStatus} />)}</div> : <div className="rounded-xl border border-dashed border-[#dce3dd] bg-white/50 px-3 py-7 text-center text-xs text-[#9aa49d]">{assignedOnly ? 'No assigned tasks here' : 'No tasks in this column'}</div>}</section>; })}</div>}{!loading && !error && assignedOnly && !tasks.length && <p className="mt-3 text-center text-xs text-[#89948c]">No tasks are assigned to you in this project.</p>}</section>;
}
