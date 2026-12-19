import apiClient from './client';

export const getExpensesApi = (params = {}) =>
  apiClient.get('/expenses', { params }).then((r) => r.data);

export const createExpenseApi = (payload) =>
  apiClient.post('/expenses', payload).then((r) => r.data);

export const updateExpenseApi = (id, payload) =>
  apiClient.put(`/expenses/${id}`, payload).then((r) => r.data);

export const deleteExpenseApi = (id) =>
  apiClient.delete(`/expenses/${id}`).then((r) => r.data);
