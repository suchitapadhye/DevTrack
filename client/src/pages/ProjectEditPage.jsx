import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import ProjectForm from '../components/ProjectForm.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { apiMessage } from '../services/api.js';
import { projectService } from '../services/projectService.js';

export default function ProjectEditPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [project, setProject] = useState(null);
  const [error, setError] = useState('');
  useEffect(() => { let active = true; projectService.get(id).then((item) => { if (active) setProject(item); }).catch((failure) => { if (active) setError(apiMessage(failure)); }); return () => { active = false; }; }, [id]);
  if (error) return <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">{error}</div>;
  if (!project) return <div className="h-80 animate-pulse rounded-2xl bg-white" />;
  if ((project.owner?._id || project.owner?.id) !== user?.id) return <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">Only the project owner can edit this project.</div>;
  const save = async (values) => {
    try { await projectService.update(id, values); toast.success('Project updated'); navigate(`/projects/${id}`); }
    catch (failure) { toast.error(apiMessage(failure)); throw new Error(apiMessage(failure)); }
  };
  return <><Link to={`/projects/${id}`} className="back-link">← Back to project</Link><ProjectForm initialValues={{ name: project.name, description: project.description || '' }} cancelTo={`/projects/${id}`} submitLabel="Save" onSave={save} /></>;
}
