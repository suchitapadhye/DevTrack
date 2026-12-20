import { useCallback, useEffect, useState } from 'react';
import { projectService } from '../services/projectService.js';
import { apiMessage } from '../services/api.js';

export function useProjects() {
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const refresh = useCallback(async () => {
    setLoading(true); setError('');
    try { setProjects(await projectService.list()); } catch (failure) { setError(apiMessage(failure)); } finally { setLoading(false); }
  }, []);
  useEffect(() => { refresh(); }, [refresh]);
  return { projects, setProjects, loading, error, refresh };
}
