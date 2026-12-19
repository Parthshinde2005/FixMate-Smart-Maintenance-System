import api from './api';

export const adminService = {
  async getDashboard() {
    const { data } = await api.get('/admin/dashboard');
    return data.data;
  },

  async getComplaints(params = {}) {
    const { data } = await api.get('/admin/complaints', { params });
    return data.data;
  },

  async assignTechnician(complaintId, technicianId, note = '') {
    const { data } = await api.patch(`/admin/complaints/${complaintId}/assign`, {
      technicianId,
      note,
    });
    return data;
  },

  async updatePriority(complaintId, priority, note = '') {
    const { data } = await api.patch(`/admin/complaints/${complaintId}/priority`, {
      priority,
      note,
    });
    return data;
  },

  async updateStatus(complaintId, payload) {
    const { data } = await api.patch(`/admin/complaints/${complaintId}/status`, payload);
    return data;
  },

  async getUsers(params = {}) {
    const { data } = await api.get('/admin/users', { params });
    return data.data;
  },

  async getUserComplaints(userId) {
    const { data } = await api.get(`/admin/users/${userId}/complaints`);
    return data.data;
  },

  async getTechnicians(params = {}) {
    const { data } = await api.get('/admin/technicians', { params });
    return data.data;
  },

  async createTechnician(payload) {
    const { data } = await api.post('/admin/technicians', payload);
    return data;
  },

  async toggleTechnicianStatus(id, isActive) {
    const { data } = await api.patch(`/admin/technicians/${id}/status`, { isActive });
    return data;
  },

  async getReports(params = {}) {
    const { data } = await api.get('/admin/reports', { params });
    return data.data;
  },

  async exportReportsCsv(params = {}) {
    const response = await api.get('/admin/reports/export', {
      params,
      responseType: 'blob',
    });
    const url = window.URL.createObjectURL(new Blob([response.data], { type: 'text/csv' }));
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute(
      'download',
      `fixmate-complaints-${new Date().toISOString().slice(0, 10)}.csv`
    );
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(url);
  },
};
