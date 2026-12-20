import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { authService } from '../services/authService.js';

const AuthContext = createContext(null);
export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const signOut = useCallback(() => { localStorage.removeItem('devtrack-token'); setUser(null); }, []);

  useEffect(() => {
    let active = true;
    const token = localStorage.getItem('devtrack-token');
    if (!token) { setLoading(false); return undefined; }
    authService.me().then((profile) => { if (active) setUser(profile); }).catch(() => {
      // The API interceptor clears rejected credentials; retain the token on network or server errors.
    }).finally(() => { if (active) setLoading(false); });
    const handleUnauthorized = () => { if (active) signOut(); };
    window.addEventListener('devtrack:unauthorized', handleUnauthorized);
    return () => { active = false; window.removeEventListener('devtrack:unauthorized', handleUnauthorized); };
  }, [signOut]);

  const signIn = useCallback(async (credentials) => { const result = await authService.login(credentials); localStorage.setItem('devtrack-token', result.token); setUser(result.user); return result.user; }, []);
  const signUp = useCallback(async (details) => { const result = await authService.register(details); localStorage.setItem('devtrack-token', result.token); setUser(result.user); return result.user; }, []);
  const value = useMemo(() => ({ user, loading, signIn, signUp, signOut }), [user, loading, signIn, signUp, signOut]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
export function useAuth() { return useContext(AuthContext); }
