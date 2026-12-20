import { useCallback, useEffect, useState } from 'react';
import { ArrowLeft, CalendarDays, CheckSquare2, MessageCircle, Pencil, Send, Trash2 } from 'lucide-react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext.jsx';
import { apiMessage } from '../services/api.js';
import { projectService } from '../services/projectService.js';
import { taskService } from '../services/taskService.js';

const statusText = { todo: 'To do', in_progress: 'In progress', completed: 'Completed' };
const idOf = (value) => value?._id || value?.id || value;
const formatDate = (date) => date ? new Date(date).toLocaleDateString(undefined, { month: 'long', day: 'numeric', year: 'numeric' }) : 'No due date';

export default function TaskDetailPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [task, setTask] = useState(null);
  const [project, setProject] = useState(null);
  const [comments, setComments] = useState([]);
  const [content, setContent] = useState('');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const load = useCallback(async () => {
    setLoading(true); setError('');
    try {
      const currentTask = await taskService.get(id);
      const [currentProject, currentComments] = await Promise.all([projectService.get(idOf(currentTask.project)), taskService.comments(id)]);
      setTask(currentTask); setProject(currentProject); setComments(currentComments);
    } catch (failure) { setError(apiMessage(failure)); } finally { setLoading(false); }
  }, [id]);
  useEffect(() => { load(); }, [load]);
  const owner = project && idOf(project.owner) === user?.id;
  const creator = task && idOf(task.createdBy) === user?.id;
  const assignee = task && idOf(task.assignedTo) === user?.id;
  const canEdit = owner || creator;
  const canUpdateStatus = canEdit || assignee;
  const updateStatus = async (status) => { setBusy(true); try { setTask(await taskService.updateStatus(id, status)); toast.success('Task status updated'); } catch (failure) { toast.error(apiMessage(failure)); } finally { setBusy(false); } };
  const addComment = async (event) => { event.preventDefault(); if (!content.trim()) return; setBusy(true); try { const created = await taskService.addComment(id, content); setComments((current) => [...current, created]); setContent(''); toast.success('Comment added'); } catch (failure) { toast.error(apiMessage(failure)); } finally { setBusy(false); } };
  const removeComment = async (comment) => { if (!window.confirm('Delete this comment?')) return; setBusy(true); try { await taskService.removeComment(comment._id); setComments((current) => current.filter((item) => item._id !== comment._id)); toast.success('Comment deleted'); } catch (failure) { toast.error(apiMessage(failure)); } finally { setBusy(false); } };
  const removeTask = async () => { if (!window.confirm('Delete this task and its comments?')) return; setBusy(true); try { await taskService.remove(id); toast.success('Task deleted'); navigate(`/projects/${idOf(task.project)}`); } catch (failure) { toast.error(apiMessage(failure)); } finally { setBusy(false); } };
  if (loading) return <div className="space-y-4"><div className="h-48 animate-pulse rounded-2xl bg-white" /><div className="h-64 animate-pulse rounded-2xl bg-white" /></div>;
  if (error) return <><Link to="/projects" className="back-link"><ArrowLeft size={15} /> Back to projects</Link><div className="mt-8 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">{error}</div></>;
  return <><Link to={`/projects/${idOf(task.project)}`} className="back-link"><ArrowLeft size={15} /> {project.name}</Link><div className="mt-7 grid gap-5 lg:grid-cols-[1fr_320px]"><section className="form-card"><div className="flex flex-wrap items-start justify-between gap-3"><div><p className="eyebrow">Task details</p><h1 className="page-heading mt-1">{task.title}</h1></div><div className="flex gap-2">{canEdit && <Link to={`/tasks/${id}/edit`} className="secondary-button gap-2"><Pencil size={14} /> Edit</Link>}{canEdit && <button onClick={removeTask} disabled={busy} className="secondary-button gap-2 text-[#a65f56]"><Trash2 size={14} /> Delete</button>}</div></div><p className="mt-5 whitespace-pre-wrap text-sm leading-7 text-[#748078]">{task.description || 'No additional details.'}</p><div className="mt-7 grid gap-5 border-t border-[#eef0ed] pt-5 sm:grid-cols-2"><div><span className="detail-label">Assignee</span><p className="mt-1 text-sm font-semibold">{task.assignedTo?.name || 'Unassigned'}</p></div><div><span className="detail-label">Created by</span><p className="mt-1 text-sm font-semibold">{task.createdBy?.name || 'Former user'}</p></div><div><span className="detail-label">Priority</span><p className={`mt-1 inline-flex rounded-full px-2.5 py-1 text-xs font-bold ${task.priority === 'high' ? 'bg-[#fae9e7] text-[#aa6258]' : task.priority === 'medium' ? 'bg-[#f7f0e2] text-[#8d713d]' : 'bg-[#e8f1eb] text-[#547a62]'}`}>{task.priority}</p></div><div><span className="detail-label">Due date</span><p className="mt-1 flex items-center gap-1.5 text-sm font-semibold"><CalendarDays size={14} /> {formatDate(task.dueDate)}</p></div></div></section><aside className="form-card"><span className="detail-label">Status</span>{canUpdateStatus ? <select aria-label="Task status" disabled={busy} className="field mt-2" value={task.status} onChange={(event) => updateStatus(event.target.value)}><option value="todo">To do</option><option value="in_progress">In progress</option><option value="completed">Completed</option></select> : <p className="mt-2 rounded-lg bg-[#f1f3f0] px-3 py-2 text-sm font-semibold">{statusText[task.status]}</p>}<p className="mt-5 text-xs leading-5 text-[#89948c]">{canEdit ? 'You can edit task details and status.' : assignee ? 'As the assignee, you can update status.' : 'You can follow the discussion and add comments.'}</p></aside></div>
    <section className="form-card mt-5"><div className="flex items-center gap-2"><MessageCircle size={17} className="text-forest" /><h2 className="section-heading">Discussion <span className="ml-1 text-xs font-medium text-[#98a29b]">{comments.length}</span></h2></div><form onSubmit={addComment} className="mt-5 flex items-start gap-3"><div className="avatar avatar-small">{user?.name?.slice(0, 1).toUpperCase()}</div><div className="min-w-0 flex-1"><label htmlFor="comment-content" className="sr-only">Write a comment</label><textarea id="comment-content" className="field min-h-20 resize-y py-3" maxLength={5000} placeholder="Share an update or ask a question..." value={content} onChange={(event) => setContent(event.target.value)} /><div className="mt-2 flex justify-end"><button className="primary-button" disabled={busy || !content.trim()}><Send size={14} /> Add comment</button></div></div></form><div className="mt-5 divide-y divide-[#eef0ed]">{comments.map((comment) => { const mayDelete = owner || idOf(comment.author) === user?.id; return <article key={comment._id} className="flex gap-3 py-4 first:pt-0"><div className="avatar avatar-small">{comment.author?.name?.slice(0, 1).toUpperCase() || '?'}</div><div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-x-2 gap-y-1"><span className="text-sm font-semibold">{comment.author?.name || 'Former user'}</span><time className="text-[11px] text-[#98a29b]">{new Date(comment.createdAt).toLocaleString()}</time></div><p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-[#66736a]">{comment.content}</p></div>{mayDelete && <button aria-label="Delete comment" title="Delete comment" disabled={busy} onClick={() => removeComment(comment)} className="self-start rounded-lg p-2 text-[#a2aaa4] hover:bg-[#f5f6f4] hover:text-[#a65f56]"><Trash2 size={15} /></button>}</article>; })}{!comments.length && <div className="py-7 text-center text-sm text-[#89948c]"><CheckSquare2 className="mx-auto mb-2 text-[#afbbb1]" size={20} />No comments yet. Start the conversation.</div>}</div></section>
  </>;
}
