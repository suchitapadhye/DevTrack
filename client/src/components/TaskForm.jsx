import { useEffect, useState } from 'react';
import { ArrowRight, CheckSquare2 } from 'lucide-react';
import Field from './Field.jsx';

const emptyTask = { title: '', description: '', assignedTo: '', priority: 'medium', status: 'todo', dueDate: '' };
const toFormValues = (task) => task ? {
  title: task.title || '', description: task.description || '', assignedTo: task.assignedTo?._id || task.assignedTo?.id || '',
  priority: task.priority || 'medium', status: task.status || 'todo', dueDate: task.dueDate ? new Date(task.dueDate).toISOString().slice(0, 10) : ''
} : emptyTask;

export default function TaskForm({ project, task, onSave }) {
  const [values, setValues] = useState(() => toFormValues(task));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const members = [...(project.members || [])];
  if (project.owner && !members.some((member) => (member._id || member.id) === (project.owner._id || project.owner.id))) members.unshift(project.owner);
  useEffect(() => setValues(toFormValues(task)), [task]);
  const submit = async (event) => {
    event.preventDefault(); setError('');
    if (values.title.trim().length < 2) { setError('Task title must be at least 2 characters.'); return; }
    const dueDate = values.dueDate ? new Date(`${values.dueDate}T00:00:00.000Z`).toISOString() : null;
    setBusy(true);
    try { await onSave({ ...values, assignedTo: values.assignedTo || null, dueDate }); }
    catch (failure) { setError(failure.message); } finally { setBusy(false); }
  };
  return <div className="form-card mx-auto mt-8 max-w-2xl"><span className="empty-icon"><CheckSquare2 size={22} /></span><p className="eyebrow mt-6">{project.name}</p><h1 className="page-heading mt-1">{task ? 'Edit task' : 'Create a task'}</h1><p className="mt-2 text-sm text-[#829087]">Give the work a clear owner, priority and next step.</p>
    <form onSubmit={submit} className="mt-8 space-y-5"><Field label="Task title" placeholder="e.g. Prepare launch checklist" maxLength={160} value={values.title} onChange={(event) => setValues({ ...values, title: event.target.value })} /><label className="block"><span className="mb-2 block text-[13px] font-semibold text-ink">Description</span><textarea className="field min-h-28 resize-y" placeholder="Add details to help the team get started..." maxLength={5000} value={values.description} onChange={(event) => setValues({ ...values, description: event.target.value })} /></label><div className="grid gap-4 sm:grid-cols-2"><label className="block"><span className="mb-2 block text-[13px] font-semibold text-ink">Assignee</span><select className="field" value={values.assignedTo} onChange={(event) => setValues({ ...values, assignedTo: event.target.value })}><option value="">Unassigned</option>{members.map((member) => <option key={member._id || member.id} value={member._id || member.id}>{member.name}{(member._id || member.id) === (project.owner?._id || project.owner?.id) ? ' · owner' : ''}</option>)}</select></label><label className="block"><span className="mb-2 block text-[13px] font-semibold text-ink">Priority</span><select className="field" value={values.priority} onChange={(event) => setValues({ ...values, priority: event.target.value })}><option value="low">Low</option><option value="medium">Medium</option><option value="high">High</option></select></label><label className="block"><span className="mb-2 block text-[13px] font-semibold text-ink">Status</span><select className="field" value={values.status} onChange={(event) => setValues({ ...values, status: event.target.value })}><option value="todo">To do</option><option value="in_progress">In progress</option><option value="completed">Completed</option></select></label><label className="block"><span className="mb-2 block text-[13px] font-semibold text-ink">Due date</span><input className="field" type="date" value={values.dueDate} onChange={(event) => setValues({ ...values, dueDate: event.target.value })} /></label></div>{error && <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}<div className="flex justify-end border-t border-[#eef0ed] pt-5"><button disabled={busy} className="primary-button">{busy ? <span className="loader loader-light" /> : <>{task ? 'Save changes' : 'Create task'} <ArrowRight size={16} /></>}</button></div></form></div>;
}
