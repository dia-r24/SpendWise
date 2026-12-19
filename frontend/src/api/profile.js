import apiClient from './client';

export const getProfileApi = () =>
  apiClient.get('/profile').then((r) => r.data);

export const updateProfileApi = (payload) =>
  apiClient.put('/profile', payload).then((r) => r.data);

export const changePasswordApi = (payload) =>
  apiClient.put('/profile/password', payload).then((r) => r.data);
