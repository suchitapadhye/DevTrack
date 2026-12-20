import { useState } from 'react';
import { FolderKanban, Plus, Search } from 'lucide-react';
import { Link } from 'react-router-dom';
import ProjectCard from '../components/ProjectCard.jsx';
import { useProjects } from '../hooks/useProjects.js';

export default function ProjectsPage() {
  const { projects, loading, error } = useProjects();
  const [query, setQuery] = useState('');
  const filtered = projects.filter((project) => `${project.name} ${project.description}`.toLowerCase().includes(query.toLowerCase()));
  return <><header className="mb-8 flex flex-wrap items-end justify-between gap-4"><div><p className="eyebrow">Workspace</p><h1 className="page-heading">Projects</h1><p className="mt-2 text-sm text-[#829087]">A home for every idea your team is bringing to life.</p></div><Link to="/projects/new" className="primary-button"><Plus size={17} /> New project</Link></header>
    <div className="mb-5 flex items-center justify-between gap-4"><div className="relative w-full max-w-sm"><Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#96a098]" /><input className="field pl-10" placeholder="Search projects..." value={query} onChange={(event) => setQuery(event.target.value)} /></div><span className="whitespace-nowrap text-xs text-[#909b93]">{projects.length} {projects.length === 1 ? 'project' : 'projects'}</span></div>
    {error && <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">{error}</div>}
    {loading ? <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{[0,1,2].map((i) => <div key={i} className="h-52 animate-pulse rounded-2xl bg-white" />)}</div> : filtered.length ? <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{filtered.map((project, i) => <ProjectCard key={project._id} project={project} index={i} />)}</div> : !error && <div className="empty-card"><span className="empty-icon"><FolderKanban size={22} /></span><h3>{query ? 'No matching projects' : 'Your project list starts here'}</h3><p>{query ? 'Try a different search.' : 'Create a project and invite the people you want to build with.'}</p>{!query && <Link to="/projects/new" className="primary-button mt-5"><Plus size={16} /> Create a project</Link>}</div>}</>;
}
