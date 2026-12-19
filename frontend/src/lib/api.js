// Helper to call the API. Adds the JWT token (if any) and parses JSON.
// Usage: api('/api/users/me'), api('/api/auth/login', { method: 'POST', body: { email, password } })
// Throws an Error with the API's { error } message on non-2xx responses.
// If a request sent with a token gets 401 (expired or invalid token), the token is
// removed and an "auth:expired" event is fired so AuthContext can log the user out.

export const TOKEN_KEY = 'token';
export const AUTH_EXPIRED_EVENT = 'auth:expired';

export async function api(path, { method = 'GET', body, headers = {} } = {}) {
  const token = localStorage.getItem(TOKEN_KEY);
  const isForm = body instanceof FormData;

  const res = await fetch(`${import.meta.env.VITE_API_URL ?? ''}${path}`, {
    method,
    headers: {
      ...(body && !isForm ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...headers,
    },
    body: body ? (isForm ? body : JSON.stringify(body)) : undefined,
  });

  const data = res.status === 204 ? null : await res.json().catch(() => null);

  if (res.status === 401 && token) {
    localStorage.removeItem(TOKEN_KEY);
    window.dispatchEvent(new Event(AUTH_EXPIRED_EVENT));
  }

  if (!res.ok) {
    const err = new Error(data?.error || `Request failed (${res.status})`);
    err.status = res.status;
    throw err;
  }
  return data;
}

export default api;
