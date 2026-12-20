import api from './api.js';

export const authService = {
  async login(credentials) { return (await api.post('/auth/login', credentials)).data.data; },
  async register(details) { return (await api.post('/auth/register', details)).data.data; },
  async me() { return (await api.get('/auth/me')).data.data.user; }
};
