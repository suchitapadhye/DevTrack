import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import TaskForm from '../components/TaskForm.jsx';
import { apiMessage } from '../services/api.js';
import { projectService } from '../services/projectService.js';
import { taskService } from '../services/taskService.js';

export default function TaskFormPage() {
  const { projectId, id } = useParams();
  const navigate = useNavigate();
  const [project, setProject] = useState(null);
  const [task, setTask] = useState(null);
  const [error, setError] = useState('');
  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const currentTask = id ? await taskService.get(id) : null;
        const currentProjectId = currentTask ? (currentTask.project?._id || currentTask.project) : projectId;
        const currentProject = await projectService.get(currentProjectId);
        if (active) { setTask(currentTask); setProject(currentProject); }
      } catch (failure) { if (active) setError(apiMessage(failure)); }
    }
    load(); return () => { active = false; };
  }, [id, projectId]);
  if (error) return <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">{error}</div>;
  if (!project) return <div className="h-80 animate-pulse rounded-2xl bg-white" />;
  const save = async (values) => {
    try {
      const result = task ? await taskService.update(task._id, values) : await taskService.create(project._id, values);
      toast.success(task ? 'Task updated' : 'Task created'); navigate(`/tasks/${result._id}`);
    } catch (failure) { toast.error(apiMessage(failure)); throw new Error(apiMessage(failure)); }
  };
  return <><Link to={task ? `/tasks/${task._id}` : `/projects/${project._id}`} className="back-link">← Back</Link><TaskForm project={project} task={task} onSave={save} /></>;
}
