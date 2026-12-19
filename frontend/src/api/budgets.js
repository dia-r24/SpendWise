import apiClient from './client';

export const getBudgetsApi = (params = {}) =>
  apiClient.get('/budgets', { params }).then((r) => r.data);

export const createBudgetApi = (payload) =>
  apiClient.post('/budgets', payload).then((r) => r.data);

export const updateBudgetApi = (id, payload) =>
  apiClient.put(`/budgets/${id}`, payload).then((r) => r.data);

export const deleteBudgetApi = (id) =>
  apiClient.delete(`/budgets/${id}`).then((r) => r.data);
