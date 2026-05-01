import axios from 'axios';
import type { SensorData, Device, ControlStrategy } from '@/store';

const API_BASE_URL = import.meta.env.VITE_API_URL || '/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
});

export const sensorApi = {
  sendData: async (data: Partial<SensorData>) => {
    const response = await api.post('/sensors/data', data);
    return response.data;
  },

  getDataByDevice: async (deviceId: string, params?: { limit?: number; startTime?: string; endTime?: string }) => {
    const response = await api.get(`/sensors/data/${deviceId}`, { params });
    return response.data;
  },

  getLatestData: async (deviceId: string) => {
    const response = await api.get(`/sensors/latest/${deviceId}`);
    return response.data;
  },

  getTrends: async (params?: { deviceId?: string; period?: '24h' | '7d' | '30d' }) => {
    const response = await api.get('/sensors/analytics/trends', { params });
    return response.data;
  },
};

export const deviceApi = {
  getAll: async (params?: { type?: string; status?: string; zone?: string }) => {
    const response = await api.get('/devices', { params });
    return response.data;
  },

  getById: async (deviceId: string) => {
    const response = await api.get(`/devices/${deviceId}`);
    return response.data;
  },

  register: async (data: Partial<Device>) => {
    const response = await api.post('/devices/register', data);
    return response.data;
  },

  updateState: async (deviceId: string, data: { currentState?: Record<string, unknown>; status?: string }) => {
    const response = await api.put(`/devices/${deviceId}/state`, data);
    return response.data;
  },

  setMode: async (deviceId: string, autoMode: boolean) => {
    const response = await api.put(`/devices/${deviceId}/mode`, { autoMode });
    return response.data;
  },

  control: async (deviceId: string, data: { action: string; parameters?: Record<string, unknown> }) => {
    const response = await api.post(`/devices/${deviceId}/control`, data);
    return response.data;
  },
};

export const strategyApi = {
  getAll: async (params?: { status?: string; zone?: string; limit?: number }) => {
    const response = await api.get('/strategies', { params });
    return response.data;
  },

  getById: async (strategyId: string) => {
    const response = await api.get(`/strategies/${strategyId}`);
    return response.data;
  },

  generate: async (data: { zone: string; context?: Record<string, unknown> }) => {
    const response = await api.post('/strategies/generate', data);
    return response.data;
  },

  execute: async (strategyId: string) => {
    const response = await api.post(`/strategies/${strategyId}/execute`);
    return response.data;
  },

  getZoneHistory: async (zone: string, params?: { limit?: number; days?: number }) => {
    const response = await api.get(`/strategies/history/zone/${zone}`, { params });
    return response.data;
  },
};

export const healthApi = {
  check: async () => {
    const response = await api.get('/health');
    return response.data;
  },
};

export default api;
