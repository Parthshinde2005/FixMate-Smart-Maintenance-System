import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  withCredentials: true, // Sends/receives HttpOnly JWT cookie
  timeout: 20000,
});

// Optional fallback: if the backend is deployed cross-origin where third-party cookies
// are blocked by browser privacy settings, attach the bearer token stored in memory/sessionStorage.
let memoryToken = null;

export function setSessionToken(token) {
  memoryToken = token || null;
}

api.interceptors.request.use((config) => {
  if (memoryToken && !config.headers.Authorization) {
    config.headers.Authorization = `Bearer ${memoryToken}`;
  }
  return config;
});

export default api;
