import { request } from './http.js';

const path = (id) => `/applications/${encodeURIComponent(id)}`;

export const applicationsApi = {
  list: (params, signal) => request('/applications', { query: params, signal }),
  stats: (signal) => request('/applications/stats', { signal }),
  get: (id, signal) => request(path(id), { signal }).then((res) => res.application),
  create: (data) =>
    request('/applications', { method: 'POST', body: data }).then((res) => res.application),
  update: (id, changes) =>
    request(path(id), { method: 'PATCH', body: changes }).then((res) => res.application),
  remove: (id) => request(path(id), { method: 'DELETE' }),
};
