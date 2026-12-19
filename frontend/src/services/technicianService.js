import api from './api';

export const technicianService = {
  async getDashboard() {
    const { data } = await api.get('/technician/dashboard');
    return data.data;
  },

  async getComplaints(params = {}) {
    const { data } = await api.get('/technician/complaints', { params });
    return data.data;
  },

  async updateStatus(complaintId, payload) {
    const { data } = await api.patch(
      `/technician/complaints/${complaintId}/status`,
      payload
    );
    return data;
  },

  async addNote(complaintId, note) {
    const { data } = await api.post(`/technician/complaints/${complaintId}/notes`, {
      note,
    });
    return data;
  },
};
