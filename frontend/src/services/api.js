import axios from 'axios';

const TOKEN_KEY = 'medislot_token';

/**
 * Shared Axios instance. Base URL comes from VITE_API_URL (frontend/.env).
 * The request interceptor attaches the JWT from localStorage as a Bearer token.
 */
const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api/v1',
  headers: { 'Content-Type': 'application/json' },
  timeout: 15000,
});

api.interceptors.request.use((config) => {
  try {
    const token = localStorage.getItem(TOKEN_KEY);
    if (token) config.headers.Authorization = `Bearer ${token}`;
  } catch {
    /* storage unavailable – request goes out unauthenticated */
  }
  return config;
});

/** Extracts the server's { message } (or a sensible fallback) from an Axios error. */
export function getErrorMessage(error, fallback = 'Something went wrong. Please try again.') {
  if (error?.response?.data?.message) return error.response.data.message;
  if (error?.code === 'ERR_NETWORK') return 'Cannot reach the MediSlot server. Is the backend running?';
  return fallback;
}

// ---- Endpoint helpers ----
export const authApi = {
  register: (data) => api.post('/auth/register', data),
  login: (data) => api.post('/auth/login', data),
  me: () => api.get('/auth/me'),
};

export const doctorApi = {
  list: () => api.get('/doctors'),
  setAvailability: (id, isAvailable) => api.patch(`/doctors/${id}`, { isAvailable }),
};

export const appointmentApi = {
  book: (data) => api.post('/appointments', data),
  mine: () => api.get('/appointments/my'),
  cancel: (id) => api.patch(`/appointments/${id}/cancel`),
  doctorSchedule: () => api.get('/appointments/doctor'),
  updateStatus: (id, status) => api.patch(`/appointments/${id}/status`, { status }),
};

export { TOKEN_KEY };
export default api;
