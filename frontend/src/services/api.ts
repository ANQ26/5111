import axios from 'axios';
import type { SensorData, Device, ControlStrategy, SettingsState, ServerConfig, BehaviorPreferences, ComfortParams, ReinforcementLearningParams } from '@/store';

const API_BASE_URL = import.meta.env.VITE_API_URL || '/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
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

export interface ValidationRule {
  min?: number;
  max?: number;
  step?: number;
  default?: number;
  unit?: string;
  type?: string;
  pattern?: string;
  example?: string;
}

export interface ValidationRules {
  serverConfig: {
    serverUrl: ValidationRule;
  };
  comfortParams: {
    targetTemp: ValidationRule;
    targetHumidity: ValidationRule;
    targetLight: ValidationRule;
    co2Threshold: ValidationRule;
  };
  reinforcementLearning: {
    learningRate: ValidationRule;
    explorationRate: ValidationRule;
    discountFactor: ValidationRule;
  };
}

export interface SettingsUpdateRequest {
  profileId?: string;
  serverConfig?: Partial<ServerConfig>;
  behaviorPreferences?: Partial<BehaviorPreferences>;
  comfortParams?: Partial<ComfortParams>;
  reinforcementLearning?: Partial<ReinforcementLearningParams>;
}

export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
  validationErrors?: Array<{ field: string; message: string }>;
}

export const settingsApi = {
  getSettings: async (profileId: string = 'default'): Promise<ApiResponse<SettingsState>> => {
    const response = await api.get(`/settings?profileId=${encodeURIComponent(profileId)}`);
    return response.data;
  },

  updateSettings: async (updates: SettingsUpdateRequest): Promise<ApiResponse<SettingsState>> => {
    const response = await api.put('/settings', updates);
    return response.data;
  },

  resetSettings: async (profileId: string = 'default'): Promise<ApiResponse<SettingsState>> => {
    const response = await api.post('/settings/reset', { profileId });
    return response.data;
  },

  syncSettings: async (profileId: string = 'default', syncSource: string = 'frontend'): Promise<ApiResponse<{ lastSyncedAt: string; profileId: string }>> => {
    const response = await api.post('/settings/sync', { profileId, syncSource });
    return response.data;
  },

  getValidationRules: async (): Promise<ApiResponse<ValidationRules>> => {
    const response = await api.get('/settings/validation-rules');
    return response.data;
  },

  validateField: (field: string, value: unknown, rules?: ValidationRules): { valid: boolean; error?: string } => {
    if (!rules) return { valid: true };

    const fieldMap: Record<string, { key: string; section: keyof ValidationRules }> = {
      serverUrl: { key: 'serverUrl', section: 'serverConfig' },
      targetTemp: { key: 'targetTemp', section: 'comfortParams' },
      targetHumidity: { key: 'targetHumidity', section: 'comfortParams' },
      targetLight: { key: 'targetLight', section: 'comfortParams' },
      co2Threshold: { key: 'co2Threshold', section: 'comfortParams' },
      learningRate: { key: 'learningRate', section: 'reinforcementLearning' },
      explorationRate: { key: 'explorationRate', section: 'reinforcementLearning' },
      discountFactor: { key: 'discountFactor', section: 'reinforcementLearning' },
    };

    const mapping = fieldMap[field];
    if (!mapping) return { valid: true };

    const rule = rules[mapping.section]?.[mapping.key as keyof typeof rules[typeof mapping.section]] as ValidationRule | undefined;
    if (!rule) return { valid: true };

    if (rule.type === 'string' && typeof value === 'string') {
      if (rule.pattern) {
        const regex = new RegExp(rule.pattern);
        if (!regex.test(value)) {
          return { valid: false, error: '格式无效' };
        }
      }
      return { valid: true };
    }

    if (typeof value === 'number') {
      if (rule.min !== undefined && value < rule.min) {
        return { valid: false, error: `值不能小于 ${rule.min}` };
      }
      if (rule.max !== undefined && value > rule.max) {
        return { valid: false, error: `值不能大于 ${rule.max}` };
      }
    }

    return { valid: true };
  }
};

export const healthApi = {
  check: async (): Promise<{ status: string; timestamp: string }> => {
    const response = await api.get('/health');
    return response.data;
  },
};

export default api;
