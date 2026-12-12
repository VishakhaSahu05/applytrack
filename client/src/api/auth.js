import { request } from './http.js';

export const authApi = {
  me: (signal) => request('/auth/me', { signal }).then((res) => res.user),
  login: (credentials) =>
    request('/auth/login', { method: 'POST', body: credentials }).then((res) => res.user),
  register: (details) =>
    request('/auth/register', { method: 'POST', body: details }).then((res) => res.user),
  logout: () => request('/auth/logout', { method: 'POST' }),
};
