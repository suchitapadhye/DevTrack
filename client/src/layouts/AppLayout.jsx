import { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { FolderKanban, LayoutDashboard, LogOut, Menu, Plus, X } from 'lucide-react';
import toast from 'react-hot-toast';
import Brand from '../components/Brand.jsx';
import { useAuth } from '../context/AuthContext.jsx';

export default function AppLayout() {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);
  const logout = () => { signOut(); toast.success('You’re signed out'); navigate('/login'); };
  const links = [{ to: '/dashboard', label: 'Overview', icon: LayoutDashboard }, { to: '/projects', label: 'Projects', icon: FolderKanban }];
  return <div className="min-h-screen bg-paper">
    <button onClick={() => setOpen(true)} className="fixed left-4 top-4 z-30 rounded-xl border bg-white p-2 text-ink shadow-sm lg:hidden" aria-label="Open navigation"><Menu size={20} /></button>
    {open && <button className="fixed inset-0 z-30 bg-ink/30 lg:hidden" onClick={close} aria-label="Close navigation overlay" />}
    <aside className={`sidebar ${open ? 'sidebar-open' : ''}`}>
      <div className="flex h-[76px] items-center justify-between border-b border-[#edf0ec] px-6"><Brand /><button className="lg:hidden" onClick={close} aria-label="Close navigation"><X size={20} /></button></div>
      <div className="px-4 pt-8"><p className="mb-3 px-3 text-[10px] font-bold uppercase tracking-[.16em] text-[#a3aca6]">Workspace</p>{links.map(({ to, label, icon: Icon }) => <NavLink key={to} to={to} onClick={close} className={({ isActive }) => `nav-link ${isActive ? 'nav-active' : ''}`}><Icon size={17} strokeWidth={1.9} />{label}</NavLink>)}</div>
      <div className="mx-5 mt-8 rounded-2xl bg-[#f0f4ef] p-4"><div className="grid h-8 w-8 place-items-center rounded-lg bg-white text-forest shadow-sm"><FolderKanban size={15} /></div><p className="mt-3 text-sm font-semibold text-ink">Keep work moving</p><p className="mt-1 text-xs leading-5 text-[#79867e]">Bring your team and project plans into one clear space.</p><NavLink to="/projects/new" onClick={close} className="mt-3 inline-flex items-center gap-1 text-xs font-bold text-forest">Create a project <Plus size={13} /></NavLink></div>
      <div className="mt-auto border-t border-[#edf0ec] p-4"><div className="flex items-center gap-3 rounded-xl p-2"><div className="avatar">{user?.name?.slice(0, 1).toUpperCase()}</div><div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold text-ink">{user?.name}</p><p className="truncate text-xs text-[#89938c]">{user?.email}</p></div><button onClick={logout} className="rounded-lg p-2 text-[#829087] hover:bg-white hover:text-ink" title="Sign out" aria-label="Sign out"><LogOut size={16} /></button></div></div>
    </aside>
    <main className="min-h-screen lg:pl-[248px]"><div className="mx-auto max-w-[1180px] px-5 pb-12 pt-[76px] sm:px-8 lg:px-12 lg:pt-12"><Outlet /></div></main>
  </div>;
}
