const TOKEN_KEY = 'snm_auth_token';

export const API_BASE = (import.meta.env.VITE_API_URL || '').replace(/\/+$/, '');

export function getToken() {
  return localStorage.getItem(TOKEN_KEY) || '';
}

export function setToken(token) {
  localStorage.setItem(TOKEN_KEY, token);
}

export function clearToken() {
  localStorage.removeItem(TOKEN_KEY);
}

async function request(url, options = {}) {
  const token = getToken();
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {}),
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(`${API_BASE}${url}`, { ...options, headers });
  const data = await res.json().catch(() => ({}));

  if (!res.ok) {
    if (res.status === 401) {
      clearToken();
    }
    throw new Error(data.error || 'Request failed');
  }
  return data;
}

export const api = {
  login: (password) =>
    request('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ password }),
    }),
  verify: () => request('/api/auth/verify'),
  getSites: () => request('/api/sites'),
  createSite: (payload) =>
    request('/api/sites', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  updateSite: (id, payload) =>
    request(`/api/sites/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),
  deleteSite: (id) =>
    request(`/api/sites/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    }),
};
