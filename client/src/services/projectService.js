import api from './api.js';

export const projectService = {
  async list() { return (await api.get('/projects')).data.data.projects; },
  async get(id) { return (await api.get(`/projects/${id}`)).data.data.project; },
  async create(input) { return (await api.post('/projects', input)).data.data.project; },
  async update(id, input) { return (await api.put(`/projects/${id}`, input)).data.data.project; },
  async remove(id) { return (await api.delete(`/projects/${id}`)).data; },
  async addMember(id, email) { return (await api.post(`/projects/${id}/members`, { email })).data.data.project; },
  async removeMember(id, userId) { return (await api.delete(`/projects/${id}/members/${userId}`)).data.data.project; }
};
