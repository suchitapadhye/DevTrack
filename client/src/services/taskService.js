import api from './api.js';

export const taskService = {
  async list(projectId, params = {}) { return (await api.get(`/projects/${projectId}/tasks`, { params })).data.data; },
  async get(id) { return (await api.get(`/tasks/${id}`)).data.data.task; },
  async create(projectId, input) { return (await api.post(`/projects/${projectId}/tasks`, input)).data.data.task; },
  async update(id, input) { return (await api.put(`/tasks/${id}`, input)).data.data.task; },
  async updateStatus(id, status) { return (await api.patch(`/tasks/${id}/status`, { status })).data.data.task; },
  async remove(id) { return (await api.delete(`/tasks/${id}`)).data; },
  async comments(id) { return (await api.get(`/tasks/${id}/comments`)).data.data.comments; },
  async addComment(id, content) { return (await api.post(`/tasks/${id}/comments`, { content })).data.data.comment; },
  async removeComment(id) { return (await api.delete(`/comments/${id}`)).data; }
};
