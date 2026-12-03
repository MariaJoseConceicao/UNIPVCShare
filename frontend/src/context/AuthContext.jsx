import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { api, TOKEN_KEY } from '../lib/api.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem(TOKEN_KEY));
  const [user, setUser] = useState(null);
  // The token whose user has already been loaded (or came from login/register).
  const [checkedToken, setCheckedToken] = useState(null);
  const loading = Boolean(token) && checkedToken !== token;

  const saveSession = useCallback(({ token: newToken, user: newUser }) => {
    localStorage.setItem(TOKEN_KEY, newToken);
    setToken(newToken);
    setUser(newUser);
    setCheckedToken(newToken);
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY);
    setToken(null);
    setUser(null);
    setCheckedToken(null);
  }, []);

  // On start-up, load the user for a saved token; drop the token if it is invalid.
  useEffect(() => {
    if (!token || checkedToken === token) return;
    let cancelled = false;
    api('/api/users/me')
      .then((me) => {
        if (cancelled) return;
        setUser(me);
        setCheckedToken(token);
      })
      .catch(() => !cancelled && logout());
    return () => {
      cancelled = true;
    };
  }, [token, checkedToken, logout]);

  const login = useCallback(
    async (email, password) => {
      const data = await api('/api/auth/login', { method: 'POST', body: { email, password } });
      saveSession(data);
      return data.user;
    },
    [saveSession],
  );

  const register = useCallback(
    async (fields) => {
      const data = await api('/api/auth/register', { method: 'POST', body: fields });
      saveSession(data);
      return data.user;
    },
    [saveSession],
  );

  const value = useMemo(
    () => ({ token, user, setUser, loading, isAuthenticated: Boolean(token && user), login, register, logout }),
    [token, user, loading, login, register, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
}

export default AuthContext;
