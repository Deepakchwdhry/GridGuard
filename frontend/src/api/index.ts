import api from './client';
import type { Token } from '../types';

export const authApi = {
  login: async (email: string, password: string): Promise<Token> => {
    const { data } = await api.post<Token>('/api/auth/login', { email, password });
    return data;
  },

  register: async (name: string, email: string, password: string, plan: string): Promise<Token> => {
    const { data } = await api.post<Token>('/api/auth/register', { name, email, password, plan });
    return data;
  },

  me: async () => {
    const { data } = await api.get('/api/auth/me');
    return data;
  },
};

export const devicesApi = {
  list: async () => { const { data } = await api.get('/api/devices'); return data; },
  create: async (payload: any) => { const { data } = await api.post('/api/devices', payload); return data; },
  get: async (id: number) => { const { data } = await api.get(`/api/devices/${id}`); return data; },
  delete: async (id: number) => { const { data } = await api.delete(`/api/devices/${id}`); return data; },
  getSensors: async (id: number) => { const { data } = await api.get(`/api/devices/${id}/sensors`); return data; },
  addSensor: async (id: number, payload: any) => { const { data } = await api.post(`/api/devices/${id}/sensors`, payload); return data; },
};

export const readingsApi = {
  get: async (deviceId: number, limit = 100) => {
    const { data } = await api.get(`/api/readings/${deviceId}?limit=${limit}`);
    return data;
  },
  latest: async (deviceId: number) => {
    const { data } = await api.get(`/api/readings/${deviceId}/latest`);
    return data;
  },
};

export const analyticsApi = {
  summary: async () => { const { data } = await api.get('/api/analytics/summary'); return data; },
  daily: async (days = 30) => { const { data } = await api.get(`/api/analytics/daily?days=${days}`); return data; },
  hourly: async (deviceId?: number, date?: string) => {
    let url = '/api/analytics/hourly';
    const params = new URLSearchParams();
    if (deviceId) params.set('device_id', String(deviceId));
    if (date) params.set('date_str', date);
    if (params.toString()) url += '?' + params.toString();
    const { data } = await api.get(url);
    return data;
  },
  appliances: async (days = 7) => { const { data } = await api.get(`/api/analytics/appliances?days=${days}`); return data; },
  weekly: async (weeks = 8) => { const { data } = await api.get(`/api/analytics/weekly?weeks=${weeks}`); return data; },
  buildingSummary: async (buildingId: number) => { const { data } = await api.get(`/api/analytics/buildings/${buildingId}/summary`); return data; },
};

export const alertsApi = {
  list: async (resolved = false) => { const { data } = await api.get(`/api/alerts?resolved=${resolved}`); return data; },
  resolve: async (id: number) => { const { data } = await api.post(`/api/alerts/${id}/resolve`); return data; },
  count: async () => { const { data } = await api.get('/api/alerts/count'); return data; },
};

export const appliancesApi = {
  list: async () => { const { data } = await api.get('/api/appliances'); return data; },
  create: async (payload: any) => { const { data } = await api.post('/api/appliances', payload); return data; },
  update: async (id: number, payload: any) => { const { data } = await api.put(`/api/appliances/${id}`, payload); return data; },
  delete: async (id: number) => { const { data } = await api.delete(`/api/appliances/${id}`); return data; },
};

export const buildingsApi = {
  list: async () => { const { data } = await api.get('/api/buildings'); return data; },
  create: async (payload: any) => { const { data } = await api.post('/api/buildings', payload); return data; },
};

export const forecastApi = {
  get: async (days = 7, deviceId?: number) => {
    let url = `/api/forecast?days=${days}`;
    if (deviceId) url += `&device_id=${deviceId}`;
    const { data } = await api.get(url);
    return data;
  },
};

export const anomalyApi = {
  detect: async (hours = 48) => { const { data } = await api.get(`/api/anomaly/detect?hours=${hours}`); return data; },
  summary: async () => { const { data } = await api.get('/api/anomaly/summary'); return data; },
};

export const recommendationsApi = {
  get: async () => { const { data } = await api.get('/api/recommendations'); return data; },
};

export const notificationsApi = {
  getSettings: () => api.get('/api/notifications/settings').then(r => r.data),
  updateSettings: (data: Record<string, unknown>) => api.put('/api/notifications/settings', data).then(r => r.data),
  sendTest: (channel: string) => api.post('/api/notifications/test', { channel }).then(r => r.data),
};


export const liveApi = {
  status: async () => { const { data } = await api.get('/api/live/status'); return data; },
  trigger: async (scenario: 'empty_room_ac_on' | 'high_usage_day') => {
    const { data } = await api.post(`/api/demo/trigger/${scenario}`); return data;
  },
  reset: async () => { const { data } = await api.post('/api/demo/reset'); return data; },
};
