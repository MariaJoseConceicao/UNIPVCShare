import { useCallback, useEffect, useMemo, useState } from 'react';
import { api, AUTH_EXPIRED_EVENT, TOKEN_KEY } from '../lib/api.js';
import { AuthContext } from './useAuth.js';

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

  // api.js fires this when the server rejects our token (e.g. it expired).
  // Logging out makes ProtectedRoute send the user to /login.
  useEffect(() => {
    window.addEventListener(AUTH_EXPIRED_EVENT, logout);
    return () => window.removeEventListener(AUTH_EXPIRED_EVENT, logout);
  }, [logout]);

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

  // Step 1 of the registration: the server emails a code. There is no account or session yet.
  const register = useCallback((fields) => api('/api/auth/register', { method: 'POST', body: fields }), []);

  // Step 2: confirms the code, which creates the account and logs the user in.
  const confirmRegistration = useCallback(
    async ({ email, password, code }) => {
      const data = await api('/api/auth/register/verify', { method: 'POST', body: { email, password, code } });
      saveSession(data);
      return data.user;
    },
    [saveSession],
  );

  const value = useMemo(
    () => ({
      token,
      user,
      setUser,
      loading,
      isAuthenticated: Boolean(token && user),
      login,
      register,
      confirmRegistration,
      logout,
    }),
    [token, user, loading, login, register, confirmRegistration, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
