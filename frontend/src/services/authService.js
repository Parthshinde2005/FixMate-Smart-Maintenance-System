import api, { setSessionToken } from './api';

export const authService = {
  async register(payload) {
    const { data } = await api.post('/auth/register', payload);
    if (data?.data?.token) setSessionToken(data.data.token);
    return data.data;
  },

  async login(payload) {
    const { data } = await api.post('/auth/login', payload);
    if (data?.data?.token) setSessionToken(data.data.token);
    return data.data;
  },

  async logout() {
    try {
      await api.post('/auth/logout');
    } finally {
      setSessionToken(null);
    }
  },

  async getMe() {
    const { data } = await api.get('/auth/me');
    return data.data.user;
  },

  async updateMe(payload) {
    const { data } = await api.patch('/auth/me', payload);
    return data.data.user;
  },
};
