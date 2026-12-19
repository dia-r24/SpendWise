import apiClient from './client';

export const getIncomeApi = (params = {}) =>
  apiClient.get('/income', { params }).then((r) => r.data);

export const getIncomeSummaryApi = (params = {}) =>
  apiClient.get('/income/summary', { params }).then((r) => r.data);

export const createIncomeApi = (payload) =>
  apiClient.post('/income', payload).then((r) => r.data);

export const updateIncomeApi = (id, payload) =>
  apiClient.put(`/income/${id}`, payload).then((r) => r.data);

export const deleteIncomeApi = (id) =>
  apiClient.delete(`/income/${id}`).then((r) => r.data);
