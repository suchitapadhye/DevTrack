import { useEffect, useState } from 'react';
import { ArrowRight, FolderKanban } from 'lucide-react';
import { Link } from 'react-router-dom';
import Field from './Field.jsx';

export default function ProjectForm({ initialValues, submitLabel, onSave, cancelTo = '/projects' }) {
  const [values, setValues] = useState(initialValues);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => setValues(initialValues), [initialValues]);
  const submit = async (event) => {
    event.preventDefault(); setError('');
    if (values.name.trim().length < 2) { setError('Project name must be at least 2 characters.'); return; }
    setBusy(true);
    try { await onSave(values); } catch (failure) { setError(failure.message); } finally { setBusy(false); }
  };
  return <div className="form-card mx-auto mt-8 max-w-2xl"><span className="empty-icon"><FolderKanban size={22} /></span><p className="eyebrow mt-6">A shared space</p><h1 className="page-heading mt-1">{submitLabel} project</h1><p className="mt-2 text-sm text-[#829087]">Keep your team and project plans moving forward together.</p>
    <form onSubmit={submit} className="mt-8 space-y-5"><Field label="Project name" placeholder="e.g. Website refresh" maxLength={100} value={values.name} onChange={(event) => setValues({ ...values, name: event.target.value })} /><label className="block"><span className="mb-2 block text-[13px] font-semibold text-ink">Description <span className="font-normal text-[#97a098]">(optional)</span></span><textarea className="field min-h-32 resize-y" placeholder="What are you working on together?" maxLength={2000} value={values.description} onChange={(event) => setValues({ ...values, description: event.target.value })} /><span className="mt-1 block text-right text-xs text-[#a0aaa3]">{values.description.length}/2000</span></label>{error && <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}<div className="flex flex-col-reverse justify-end gap-3 border-t border-[#eef0ed] pt-5 sm:flex-row"><Link to={cancelTo} className="secondary-button">Cancel</Link><button disabled={busy} className="primary-button">{busy ? <span className="loader loader-light" /> : <>{submitLabel} project <ArrowRight size={16} /></>}</button></div></form></div>;
}
