export function getErrorMessage(error, fallback = 'Something went wrong. Please try again.') {
  if (!error) return fallback;
  const data = error.response?.data;
  if (typeof data?.error === 'string' && data.error.trim()) {
    return data.error;
  }
  if (typeof data?.message === 'string' && data.message.trim()) {
    return data.message;
  }
  if (error.message === 'Network Error') {
    return 'Unable to reach the server. Please make sure the backend is running.';
  }
  return error.message || fallback;
}
