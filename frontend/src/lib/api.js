// Helper to call the API. Adds the JWT token (if any) and parses JSON.
// Usage: api('/api/users/me'), api('/api/auth/login', { method: 'POST', body: { email, password } })
// Throws an Error with the API's { error } message on non-2xx responses.

export const TOKEN_KEY = 'token';

export async function api(path, { method = 'GET', body, headers = {} } = {}) {
  const token = localStorage.getItem(TOKEN_KEY);
  const isForm = body instanceof FormData;

  const res = await fetch(path, {
    method,
    headers: {
      ...(body && !isForm ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...headers,
    },
    body: body ? (isForm ? body : JSON.stringify(body)) : undefined,
  });

  const data = res.status === 204 ? null : await res.json().catch(() => null);

  if (!res.ok) {
    const err = new Error(data?.error || `Request failed (${res.status})`);
    err.status = res.status;
    throw err;
  }
  return data;
}

export default api;
