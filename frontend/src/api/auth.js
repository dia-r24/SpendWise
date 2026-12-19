import apiClient from './client';

export const registerApi = (payload) =>
  apiClient.post('/auth/register', payload).then((r) => r.data);

export const loginApi = (payload) =>
  apiClient.post('/auth/login', payload).then((r) => r.data);

export const logoutApi = () =>
  apiClient.post('/auth/logout').then((r) => r.data);

export const meApi = () =>
  apiClient.get('/auth/me').then((r) => r.data);
