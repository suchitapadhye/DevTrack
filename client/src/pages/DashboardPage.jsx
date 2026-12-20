import { useState } from 'react';
import { Activity, AlertCircle, ArrowRight, CheckCircle2, Circle, FolderKanban, ListTodo, Plus, RefreshCw } from 'lucide-react';
import { Link } from 'react-router-dom';
import DashboardProjectCard from '../components/DashboardProjectCard.jsx';
import { DashboardTaskList } from '../components/DashboardTaskList.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useDashboard } from '../hooks/useDashboard.js';

function StatCard({ label, value, note, icon: Icon, tone, loading }) {
  return <article className="stat-card"><span className={`stat-icon ${tone}`}><Icon size={18} /></span><p className="mt-4 text-xs font-medium text-[#859088]">{label}</p>{loading ? <div className="mt-2 h-8 w-16 animate-pulse rounded bg-[#f0f2ef]" /> : <div className="mt-1 flex items-end justify-between gap-2"><strong>{value}</strong><span className="mb-1 text-[10px] text-[#97a098]">{note}</span></div>}</article>;
}

export default function DashboardPage() {
  const { user } = useAuth();
  const { dashboard, loading, error, refresh } = useDashboard();
  const [retrying, setRetrying] = useState(false);
  const retry = async () => { setRetrying(true); await refresh(); setRetrying(false); };
  const stats = dashboard?.stats || {};
  const firstName = user?.name?.split(' ')[0];
  return <>
    <header className="mb-8 flex flex-wrap items-end justify-between gap-4"><div><p className="eyebrow">Your workspace</p><h1 className="page-heading">Good morning, {firstName}<span className="text-[#8ebaa0">.</span></h1><p className="mt-2 text-sm text-[#829087]">A clear view of your projects and the work ahead.</p></div><Link to="/projects/new" className="primary-button"><Plus size={17} /> New project</Link></header>
    {error && <div role="alert" className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"><span>{error}</span><button className="secondary-button min-h-9 gap-2" onClick={retry} disabled={retrying}><RefreshCw size={14} className={retrying ? 'animate-spin' : ''} /> Retry</button></div>}
    <section aria-label="Workspace statistics" className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5"><StatCard label="Total projects" value={error ? '—' : stats.totalProjects || 0} note="accessible" icon={FolderKanban} tone="bg-[#e7f2ed] text-forest" loading={loading} /><StatCard label="Total tasks" value={error ? '—' : stats.totalTasks || 0} note={error ? 'unavailable' : `${stats.todo || 0} awaiting`} icon={ListTodo} tone="bg-[#edf0fb] text-[#586b9d]" loading={loading} /><StatCard label="Completed" value={error ? '—' : stats.completed || 0} note="tasks done" icon={CheckCircle2} tone="bg-[#e7f2ed] text-forest" loading={loading} /><StatCard label="In progress" value={error ? '—' : stats.inProgress || 0} note="being worked on" icon={Activity} tone="bg-[#f7f0e2] text-[#92713c]" loading={loading} /><StatCard label="Overdue" value={error ? '—' : stats.overdue || 0} note="needs attention" icon={AlertCircle} tone="bg-[#fae9e7] text-[#aa6258]" loading={loading} /></section>
    <section className="mt-9"><div className="mb-4 flex items-end justify-between gap-3"><div><h2 className="section-heading">Project overview</h2><p className="mt-1 text-sm text-[#89948c]">Recently updated spaces and their progress</p></div><Link to="/projects" className="inline-flex items-center gap-1 text-xs font-semibold text-forest">All projects <ArrowRight size={14} /></Link></div>{loading ? <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{[0, 1, 2].map((index) => <div key={index} className="h-52 animate-pulse rounded-2xl bg-white" />)}</div> : dashboard?.projects?.length ? <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{dashboard.projects.slice(0, 6).map((project, index) => <DashboardProjectCard key={project._id} project={project} index={index} />)}</div> : !error && <div className="empty-card min-h-52"><span className="empty-icon"><FolderKanban size={21} /></span><h3>No projects yet</h3><p>Create your first project and invite teammates to plan work together.</p><Link to="/projects/new" className="primary-button mt-4"><Plus size={15} /> Create a project</Link></div>}</section>
    <section className="mt-9 grid gap-5 xl:grid-cols-2"><article className="form-card"><div className="mb-4 flex items-center justify-between"><div><h2 className="section-heading">Recent task updates</h2><p className="mt-1 text-xs text-[#89948c]">Latest changes across your projects</p></div><span className="stat-icon bg-[#edf0fb] text-[#586b9d]"><Circle size={17} /></span></div>{loading ? <div className="h-56 animate-pulse rounded-xl bg-[#f8f9f7]" /> : <DashboardTaskList tasks={dashboard?.recentTasks || []} mode="recent" />}</article><article className="form-card"><div className="mb-4 flex items-center justify-between"><div><h2 className="section-heading">Upcoming deadlines</h2><p className="mt-1 text-xs text-[#89948c]">Due in the next 14 days, including overdue</p></div><span className="stat-icon bg-[#f7f0e2] text-[#92713c]"><AlertCircle size={17} /></span></div>{loading ? <div className="h-56 animate-pulse rounded-xl bg-[#f8f9f7]" /> : <DashboardTaskList tasks={dashboard?.upcomingTasks || []} mode="deadline" />}</article></section>
  </>;
}
