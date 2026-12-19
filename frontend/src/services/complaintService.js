import api from './api';

export const complaintService = {
  async getDashboard() {
    const { data } = await api.get('/complaints/dashboard');
    return data.data;
  },

  async list(params = {}) {
    const { data } = await api.get('/complaints', { params });
    return data.data;
  },

  async create(formData) {
    const { data } = await api.post('/complaints', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return data;
  },

  async getById(id) {
    const { data } = await api.get(`/complaints/${id}`);
    return data.data;
  },

  async getHistory(id) {
    const { data } = await api.get(`/complaints/${id}/history`);
    return data.data;
  },

  async cancel(id, reason = '') {
    const { data } = await api.patch(`/complaints/${id}/cancel`, { reason });
    return data;
  },

  async remove(id) {
    const { data } = await api.delete(`/complaints/${id}`);
    return data;
  },

  async submitFeedback(id, payload) {
    const { data } = await api.post(`/complaints/${id}/feedback`, payload);
    return data;
  },
};
