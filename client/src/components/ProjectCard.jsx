import { ArrowUpRight, FolderKanban, Users } from 'lucide-react';
import { Link } from 'react-router-dom';

const palettes = [['#e6f0eb', '#285b49'], ['#f7ecdc', '#92713c'], ['#e9e9f7', '#626293'], ['#f8e7e5', '#a45f56']];
export default function ProjectCard({ project, index = 0 }) {
  const [bg, color] = palettes[index % palettes.length];
  const members = project.members?.length || 0;
  return <Link to={`/projects/${project._id}`} className="project-card group block rounded-2xl border border-[#e9ece8] bg-white p-5">
    <div className="flex items-start justify-between"><span className="grid h-11 w-11 place-items-center rounded-xl" style={{ background: bg, color }}><FolderKanban size={20} /></span><ArrowUpRight size={18} className="text-[#a8b1aa] transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-forest" /></div>
    <h3 className="mt-5 truncate font-semibold tracking-[-.02em] text-ink">{project.name}</h3>
    <p className="mt-1.5 line-clamp-2 min-h-10 text-sm leading-5 text-[#7b8780]">{project.description || 'A shared space for your team’s work.'}</p>
    <div className="mt-5 flex items-center justify-between border-t border-[#eef0ed] pt-4 text-xs text-[#78837d]"><span className="flex items-center gap-1.5"><Users size={14} /> {members} {members === 1 ? 'member' : 'members'}</span><span>{new Date(project.updatedAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}</span></div>
  </Link>;
}
