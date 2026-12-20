import { useCallback, useEffect, useState } from 'react';
import { apiMessage } from '../services/api.js';
import { dashboardService } from '../services/dashboardService.js';

export function useDashboard() {
  const [dashboard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const refresh = useCallback(async () => {
    setLoading(true); setError('');
    try { setDashboard(await dashboardService.getStats()); }
    catch (failure) { setError(apiMessage(failure)); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { refresh(); }, [refresh]);
  return { dashboard, loading, error, refresh };
}
