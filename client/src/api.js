const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:4000/api';

async function request(path, options = {}) {
  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      ...(options.body ? { 'Content-Type': 'application/json' } : {}),
      ...options.headers
    }
  });

  if (!response.ok) {
    const result = await response.json().catch(() => ({}));
    throw new Error(result.message || `Error de solicitud (${response.status})`);
  }
  if (response.status === 204) return null;
  return response.json();
}

export const usersApi = {
  list: (params) => request(`/users?${new URLSearchParams(params)}`),
  stats: () => request('/users/stats'),
  create: (data) => request('/users', { method: 'POST', body: JSON.stringify(data) }),
  update: (id, data) =>
    request(`/users/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),
  remove: (id) => request(`/users/${id}`, { method: 'DELETE' })
};

export const employeesApi = {
  list: (params) => request(`/employees?${new URLSearchParams(params)}`),
  stats: () => request('/employees/stats'),
  create: (data) => request('/employees', { method: 'POST', body: JSON.stringify(data) }),
  update: (id, data) =>
    request(`/employees/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),
  remove: (id) => request(`/employees/${id}`, { method: 'DELETE' })
};

export const departmentsApi = {
  list: (params) => request(`/departments?${new URLSearchParams(params)}`),
  stats: () => request('/departments/stats'),
  create: (data) => request('/departments', { method: 'POST', body: JSON.stringify(data) }),
  update: (id, data) =>
    request(`/departments/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),
  remove: (id) => request(`/departments/${id}`, { method: 'DELETE' })
};

export const officesApi = {
  list: (params) => request(`/offices?${new URLSearchParams(params)}`),
  stats: () => request('/offices/stats'),
  create: (data) => request('/offices', { method: 'POST', body: JSON.stringify(data) }),
  update: (id, data) =>
    request(`/offices/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),
  remove: (id) => request(`/offices/${id}`, { method: 'DELETE' })
};

export const settingsApi = {
  get: () => request('/settings'),
  update: (data) => request('/settings', { method: 'PATCH', body: JSON.stringify(data) })
};
