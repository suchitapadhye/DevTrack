import { useEffect, useState } from 'react';
import { ArrowLeft, CalendarDays, Columns3, FolderKanban, ListTodo, MailPlus, Pencil, ShieldCheck, Trash2, Users } from 'lucide-react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext.jsx';
import { apiMessage } from '../services/api.js';
import { projectService } from '../services/projectService.js';
import TaskList from '../components/TaskList.jsx';
import KanbanBoard from '../components/KanbanBoard.jsx';

export default function ProjectDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [project, setProject] = useState(null);
  const [loading, setLoading] = useState(true);
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [taskView, setTaskView] = useState('list');
  useEffect(() => {
    let active = true;
    setLoading(true); setError('');
    projectService.get(id).then((item) => { if (active) setProject(item); })
      .catch((failure) => { if (active) setError(apiMessage(failure)); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [id]);
  const owner = project && (project.owner?._id === user?.id || project.owner?.id === user?.id);
  const addMember = async (event) => { event.preventDefault(); setBusy(true); try { setProject(await projectService.addMember(id, email)); setEmail(''); toast.success('Teammate added'); } catch (failure) { toast.error(apiMessage(failure)); } finally { setBusy(false); } };
  const removeMember = async (member) => { if (!window.confirm(`Remove ${member.name} from this project? Their task assignments will be cleared.`)) return; setBusy(true); try { setProject(await projectService.removeMember(id, member._id || member.id)); toast.success('Member removed'); } catch (failure) { toast.error(apiMessage(failure)); } finally { setBusy(false); } };
  const removeProject = async () => { if (!window.confirm(`Delete “${project.name}” and all its tasks and comments? This cannot be undone.`)) return; setBusy(true); try { await projectService.remove(id); toast.success('Project deleted'); navigate('/projects'); } catch (failure) { toast.error(apiMessage(failure)); } finally { setBusy(false); } };
  if (loading) return <div className="space-y-5"><div className="h-32 animate-pulse rounded-2xl bg-white" /><div className="h-64 animate-pulse rounded-2xl bg-white" /></div>;
  if (error) return <><Link to="/projects" className="back-link"><ArrowLeft size={15} /> Back to projects</Link><div className="mt-8 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">{error}</div></>;
  return <><Link to="/projects" className="back-link"><ArrowLeft size={15} /> Back to projects</Link>
    <header className="mt-7 flex flex-wrap items-start justify-between gap-4"><div className="flex items-start gap-4"><span className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-[#e7f2ed] text-forest"><FolderKanban size={24} /></span><div className="min-w-0"><p className="eyebrow">Project space</p><h1 className="page-heading break-words">{project.name}</h1><p className="mt-1 text-sm text-[#829087]">Created {new Date(project.createdAt).toLocaleDateString(undefined, { month: 'long', day: 'numeric', year: 'numeric' })}</p></div></div>{owner && <div className="flex gap-2"><Link to={`/projects/${id}/edit`} className="secondary-button gap-2"><Pencil size={14} /> Edit project</Link><button disabled={busy} onClick={removeProject} className="secondary-button gap-2 text-[#a65f56]" aria-label="Delete project"><Trash2 size={14} /> Delete</button></div>}</header>
    <div className="mt-7 grid gap-5 lg:grid-cols-[1fr_350px]"><section className="form-card"><h2 className="section-heading">About this project</h2><p className="mt-3 whitespace-pre-wrap text-sm leading-7 text-[#748078]">{project.description || 'No description has been added yet.'}</p><div className="mt-7 flex items-center gap-2 border-t border-[#eef0ed] pt-5 text-xs text-[#88948c]"><CalendarDays size={15} /> Updated {new Date(project.updatedAt).toLocaleDateString()}</div></section><section className="form-card"><div className="flex items-center justify-between"><div><h2 className="section-heading">People</h2><p className="mt-1 text-xs text-[#89948c]">{project.members.length} team members</p></div><span className="stat-icon bg-[#e7f2ed] text-forest"><Users size={17} /></span></div>{owner && <form onSubmit={addMember} className="mt-5 flex gap-2"><label className="sr-only" htmlFor="invite-email">Teammate email</label><input id="invite-email" required type="email" className="field min-w-0 flex-1" placeholder="teammate@email.com" value={email} onChange={(event) => setEmail(event.target.value)} /><button className="icon-button" disabled={busy} aria-label="Invite teammate"><MailPlus size={17} /></button></form>}<div className="mt-5 space-y-3">{project.members.map((member) => { const isOwner = member._id === (project.owner?._id || project.owner?.id); return <div key={member._id} className="flex items-center gap-3 rounded-xl bg-[#f8f9f7] p-3"><div className="avatar avatar-small">{member.name?.slice(0, 1).toUpperCase()}</div><div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold text-ink">{member.name}</p><p className="truncate text-xs text-[#89948c]">{member.email}</p></div>{isOwner ? <span className="text-xs font-semibold text-forest">Owner <ShieldCheck className="ml-1 inline" size={15} /></span> : owner && <button disabled={busy} onClick={() => removeMember(member)} className="text-xs font-medium text-[#9b625d] hover:text-red-700">Remove</button>}</div>; })}</div></section></div>
    <div className="mt-10 flex items-center justify-between gap-3"><div><h2 className="section-heading">Project work</h2><p className="mt-1 text-sm text-[#89948c]">Tasks, owners and delivery progress</p></div><div role="tablist" aria-label="Project task view" className="inline-flex rounded-xl border border-[#e4e9e4] bg-white p-1"><button role="tab" aria-selected={taskView === 'list'} onClick={() => setTaskView('list')} className={`view-tab ${taskView === 'list' ? 'view-tab-active' : ''}`}><ListTodo size={14} /> List</button><button role="tab" aria-selected={taskView === 'board'} onClick={() => setTaskView('board')} className={`view-tab ${taskView === 'board' ? 'view-tab-active' : ''}`}><Columns3 size={14} /> Board</button></div></div>
    {taskView === 'list' ? <TaskList key={`${id}-${project.updatedAt}`} projectId={id} /> : <KanbanBoard key={`${id}-${project.updatedAt}`} projectId={id} projectOwnerId={project.owner?._id || project.owner?.id} userId={user?.id} />}
  </>;
}
