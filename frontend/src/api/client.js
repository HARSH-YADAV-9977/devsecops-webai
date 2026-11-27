const BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api';

export function getStoredToken() {
  return localStorage.getItem('shopcare_token') || '';
}

export function setStoredToken(token) {
  if (token) {
    localStorage.setItem('shopcare_token', token);
  } else {
    localStorage.removeItem('shopcare_token');
  }
}

export async function apiFetch(path, options = {}) {
  const token = getStoredToken();
  const headers = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.headers || {}),
  };

  let res;
  try {
    res = await fetch(`${BASE_URL}${path}`, { ...options, headers });
  } catch {
    throw new Error('Unable to connect to the server. Please check if the backend is running.');
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const detailMsg = Array.isArray(data.details) && data.details.length > 0
      ? data.details.map((d) => d.message).join(', ')
      : '';
    throw new Error(detailMsg || data.error || `Request failed (${res.status})`);
  }
  return data;
}

export const authApi = {
  login: (body) => apiFetch('/auth/login', { method: 'POST', body: JSON.stringify(body) }),
  register: (body) => apiFetch('/auth/register', { method: 'POST', body: JSON.stringify(body) }),
  me: () => apiFetch('/auth/me'),
};

export const ordersApi = {
  list: () => apiFetch('/orders'),
  get: (id) => apiFetch(`/orders/${encodeURIComponent(id)}`),
};

export const ticketsApi = {
  list: (params = {}) => {
    const qs = new URLSearchParams(
      Object.entries(params).filter(([, v]) => v !== undefined && v !== '')
    ).toString();
    return apiFetch(`/tickets${qs ? `?${qs}` : ''}`);
  },
  get: (id) => apiFetch(`/tickets/${id}`),
  create: (body) => apiFetch('/tickets', { method: 'POST', body: JSON.stringify(body) }),
  update: (id, body) => apiFetch(`/tickets/${id}`, { method: 'PATCH', body: JSON.stringify(body) }),
  sendMessage: (id, content) =>
    apiFetch(`/tickets/${id}/messages`, { method: 'POST', body: JSON.stringify({ content }) }),
};

export const refundsApi = {
  list: () => apiFetch('/refunds'),
  create: (body, idempotencyKey) =>
    apiFetch('/refunds', {
      method: 'POST',
      headers: idempotencyKey ? { 'Idempotency-Key': idempotencyKey } : {},
      body: JSON.stringify(body),
    }),
};

export const escalationsApi = {
  list: (decision = '') => apiFetch(`/escalations${decision ? `?decision=${decision}` : ''}`),
  review: (id, body) =>
    apiFetch(`/escalations/${id}/review`, { method: 'POST', body: JSON.stringify(body) }),
};

export const policiesApi = {
  list: () => apiFetch('/policies'),
};

export const auditApi = {
  list: () => apiFetch('/audit-events'),
};
