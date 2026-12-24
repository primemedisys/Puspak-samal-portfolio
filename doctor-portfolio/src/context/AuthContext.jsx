import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import api from '../services/api';
import * as authService from '../services/authService';

const AuthContext = createContext(null);

// Not a secret – only remembers that this browser logged in, so public visitors
// don't trigger a /auth/me request on every page load.
const SESSION_HINT = 'staff-session';
const hint = {
  get: () => {
    try {
      return localStorage.getItem(SESSION_HINT) === '1';
    } catch {
      return false;
    }
  },
  set: (on) => {
    try {
      if (on) localStorage.setItem(SESSION_HINT, '1');
      else localStorage.removeItem(SESSION_HINT);
    } catch {
      // Storage blocked – the session still works for this page view.
    }
  },
};

export const homeFor = (role) => (role === 'admin' ? '/admin' : '/reception');

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [checking, setChecking] = useState(hint.get());

  // Restore an existing session on page load.
  useEffect(() => {
    if (!hint.get()) return;
    authService
      .getMe()
      .then(setUser)
      .catch(() => hint.set(false))
      .finally(() => setChecking(false));
  }, []);

  // If any request comes back 401 (expired or revoked session), drop the user so
  // protected pages redirect to login.
  useEffect(() => {
    const id = api.interceptors.response.use(undefined, (error) => {
      const url = error?.config?.url || '';
      if (error?.response?.status === 401 && !url.startsWith('/auth/login')) {
        hint.set(false);
        setUser(null);
      }
      return Promise.reject(error);
    });
    return () => api.interceptors.response.eject(id);
  }, []);

  const login = useCallback(async (credentials) => {
    const loggedIn = await authService.login(credentials);
    hint.set(true);
    setUser(loggedIn);
    return loggedIn;
  }, []);

  const logout = useCallback(async () => {
    try {
      await authService.logout();
    } finally {
      hint.set(false);
      setUser(null);
    }
  }, []);

  const value = useMemo(() => ({ user, checking, login, logout, isAdmin: user?.role === 'admin' }), [user, checking, login, logout]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
