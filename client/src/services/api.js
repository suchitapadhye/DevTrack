import axios from 'axios';

const api = axios.create({ baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api', headers: { 'Content-Type': 'application/json' } });
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('devtrack-token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});
api.interceptors.response.use((response) => response, (error) => {
  if (error.response?.status === 401) {
    localStorage.removeItem('devtrack-token');
    window.dispatchEvent(new Event('devtrack:unauthorized'));
  }
  return Promise.reject(error);
});
export const apiMessage = (error) => error.response?.data?.message || 'Something went wrong. Please try again.';
export default api;
