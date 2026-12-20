import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import ProjectForm from '../components/ProjectForm.jsx';
import { projectService } from '../services/projectService.js';
import { apiMessage } from '../services/api.js';

export default function ProjectFormPage() {
  const navigate = useNavigate();
  const save = async (values) => {
    try { const project = await projectService.create(values); toast.success('Project created'); navigate(`/projects/${project._id}`); }
    catch (failure) { toast.error(apiMessage(failure)); throw new Error(apiMessage(failure)); }
  };
  return <><Link to="/projects" className="back-link">← Back to projects</Link><ProjectForm initialValues={{ name: '', description: '' }} cancelTo="/projects" submitLabel="Create" onSave={save} /></>;
}
