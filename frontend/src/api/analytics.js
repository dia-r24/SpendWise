import apiClient from './client';

export const getDashboardApi = (params = {}) =>
  apiClient.get('/analytics/dashboard', { params }).then((r) => r.data);

export const getReportApi = (params = {}) =>
  apiClient.get('/analytics/report', { params }).then((r) => r.data);

export const exportCsvApi = async (params = {}) => {
  const response = await apiClient.get('/analytics/export', {
    params,
    responseType: 'blob',
  });
  const disposition = response.headers['content-disposition'] || '';
  const match = disposition.match(/filename="?([^"]+)"?/i);
  const filename = match ? match[1] : 'transactions.csv';
  const blobUrl = window.URL.createObjectURL(new Blob([response.data], { type: 'text/csv;charset=utf-8;' }));
  const link = document.createElement('a');
  link.href = blobUrl;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.URL.revokeObjectURL(blobUrl);
  return filename;
};
