import axios, { AxiosError, type AxiosInstance, type InternalAxiosRequestConfig, type AxiosResponse } from 'axios';
import type { SensorData, Device, ControlStrategy, SettingsState, ServerConfig, BehaviorPreferences, ComfortParams, ReinforcementLearningParams } from '@/store';

const API_BASE_URL = import.meta.env.VITE_API_URL || '/api';

export interface ApiError {
  message: string;
  status?: number;
  code?: string;
  details?: unknown;
  isNetworkError?: boolean;
  isTimeout?: boolean;
}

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

const pendingRequests = new Map<string, AbortController>();

function generateRequestKey(config: InternalAxiosRequestConfig): string {
  const { method, url, params, data } = config;
  return `${method?.toUpperCase()}:${url}:${JSON.stringify(params)}:${typeof data === 'object' ? JSON.stringify(data) : data}`;
}

function isNetworkError(error: AxiosError): boolean {
  return (
    !error.response ||
    error.code === 'NETWORK_ERROR' ||
    error.message === 'Network Error'
  );
}

function isTimeoutError(error: AxiosError): boolean {
  return error.code === 'ECONNABORTED' || error.message.includes('timeout');
}

function normalizeError(error: AxiosError | Error): ApiError {
  if (axios.isAxiosError(error)) {
    const axiosError = error as AxiosError;
    const apiError: ApiError = {
      message: axiosError.message || '发生未知错误',
      status: axiosError.response?.status,
      code: axiosError.code,
      isNetworkError: isNetworkError(axiosError),
      isTimeout: isTimeoutError(axiosError),
    };

    const responseData = axiosError.response?.data as { error?: string; message?: string; details?: unknown };
    if (responseData) {
      apiError.message = responseData.error || responseData.message || apiError.message;
      apiError.details = responseData.details;
    }

    if (apiError.isNetworkError) {
      apiError.message = '网络连接失败，请检查网络连接';
    } else if (apiError.isTimeout) {
      apiError.message = '请求超时，请稍后重试';
    } else if (apiError.status === 401) {
      apiError.message = '未授权，请重新登录';
    } else if (apiError.status === 403) {
      apiError.message = '权限不足';
    } else if (apiError.status === 404) {
      apiError.message = '请求的资源不存在';
    } else if (apiError.status && apiError.status >= 500) {
      apiError.message = '服务器错误，请稍后重试';
    }

    return apiError;
  }

  return {
    message: error.message || '发生未知错误',
  };
}

const createApiClient = (): AxiosInstance => {
  const api = axios.create({
    baseURL: API_BASE_URL,
    timeout: 15000,
    headers: {
      'Content-Type': 'application/json',
    },
  });

  api.interceptors.request.use(
    (config: InternalAxiosRequestConfig) => {
      if (config.signal) {
        return config;
      }

      const requestKey = generateRequestKey(config);
      
      if (pendingRequests.has(requestKey)) {
        const existingController = pendingRequests.get(requestKey);
        if (existingController) {
          existingController.abort();
        }
      }

      const controller = new AbortController();
      pendingRequests.set(requestKey, controller);
      config.signal = controller.signal;

      return config;
    },
    (error) => {
      console.error('Request interceptor error:', error);
      return Promise.reject(error);
    }
  );

  api.interceptors.response.use(
    (response: AxiosResponse) => {
      const requestKey = generateRequestKey(response.config as InternalAxiosRequestConfig);
      pendingRequests.delete(requestKey);
      
      return response;
    },
    (error: AxiosError) => {
      if (error.config) {
        const requestKey = generateRequestKey(error.config as InternalAxiosRequestConfig);
        pendingRequests.delete(requestKey);
      }

      if (error.code === 'ERR_CANCELED') {
        console.log('Request was cancelled:', error.message);
        return Promise.reject({
          message: '请求已取消',
          isCancelled: true,
        });
      }

      const normalizedError = normalizeError(error);
      console.error('API Error:', normalizedError);
      
      return Promise.reject(normalizedError);
    }
  );

  return api;
};

const api = createApiClient();

function handleApiError(error: unknown): ApiError {
  if (error && typeof error === 'object' && 'message' in error) {
    return error as ApiError;
  }
  return { message: '发生未知错误' };
}

function isCancelledError(error: unknown): boolean {
  return error !== null && typeof error === 'object' && 'isCancelled' in error && (error as { isCancelled: boolean }).isCancelled;
}

function wrapApiCall<T>(
  call: () => Promise<T>,
  fallbackValue?: T
): () => Promise<{ data: T | null; error: ApiError | null }> {
  return async () => {
    try {
      const data = await call();
      return { data, error: null };
    } catch (error) {
      if (isCancelledError(error)) {
        return { data: null, error: null };
      }
      const apiError = handleApiError(error);
      return { data: fallbackValue ?? null, error: apiError };
    }
  };
}

export const sensorApi = {
  sendData: async (data: Partial<SensorData>): Promise<ApiResponse> => {
    try {
      const response = await api.post('/sensors/data', data);
      return response.data;
    } catch (error) {
      throw handleApiError(error);
    }
  },

  getDataByDevice: async (
    deviceId: string,
    params?: { limit?: number; startTime?: string; endTime?: string }
  ): Promise<ApiResponse<SensorData[]>> => {
    try {
      const response = await api.get(`/sensors/data/${deviceId}`, { params });
      return response.data;
    } catch (error) {
      throw handleApiError(error);
    }
  },

  getLatestData: async (deviceId: string): Promise<ApiResponse<SensorData>> => {
    try {
      const response = await api.get(`/sensors/latest/${deviceId}`);
      return response.data;
    } catch (error) {
      throw handleApiError(error);
    }
  },

  getTrends: async (
    params?: { deviceId?: string; period?: '24h' | '7d' | '30d' }
  ): Promise<ApiResponse> => {
    try {
      const response = await api.get('/sensors/analytics/trends', { params });
      return response.data;
    } catch (error) {
      throw handleApiError(error);
    }
  },
};

export const deviceApi = {
  getAll: async (
    params?: { type?: string; status?: string; zone?: string }
  ): Promise<ApiResponse<Device[]>> => {
    try {
      const response = await api.get('/devices', { params });
      return response.data;
    } catch (error) {
      throw handleApiError(error);
    }
  },

  getById: async (deviceId: string): Promise<ApiResponse<Device>> => {
    try {
      const response = await api.get(`/devices/${deviceId}`);
      return response.data;
    } catch (error) {
      throw handleApiError(error);
    }
  },

  register: async (data: Partial<Device>): Promise<ApiResponse<Device>> => {
    try {
      const response = await api.post('/devices/register', data);
      return response.data;
    } catch (error) {
      throw handleApiError(error);
    }
  },

  updateState: async (
    deviceId: string,
    data: { currentState?: Record<string, unknown>; status?: string }
  ): Promise<ApiResponse<Device>> => {
    try {
      const response = await api.put(`/devices/${deviceId}/state`, data);
      return response.data;
    } catch (error) {
      throw handleApiError(error);
    }
  },

  setMode: async (deviceId: string, autoMode: boolean): Promise<ApiResponse<Device>> => {
    try {
      const response = await api.put(`/devices/${deviceId}/mode`, { autoMode });
      return response.data;
    } catch (error) {
      throw handleApiError(error);
    }
  },

  control: async (
    deviceId: string,
    data: { action: string; parameters?: Record<string, unknown> }
  ): Promise<ApiResponse> => {
    try {
      const response = await api.post(`/devices/${deviceId}/control`, data);
      return response.data;
    } catch (error) {
      throw handleApiError(error);
    }
  },
};

export const strategyApi = {
  getAll: async (
    params?: { status?: string; zone?: string; limit?: number }
  ): Promise<ApiResponse<ControlStrategy[]>> => {
    try {
      const response = await api.get('/strategies', { params });
      return response.data;
    } catch (error) {
      throw handleApiError(error);
    }
  },

  getById: async (strategyId: string): Promise<ApiResponse<ControlStrategy>> => {
    try {
      const response = await api.get(`/strategies/${strategyId}`);
      return response.data;
    } catch (error) {
      throw handleApiError(error);
    }
  },

  generate: async (
    data: { zone: string; context?: Record<string, unknown> }
  ): Promise<ApiResponse<ControlStrategy>> => {
    try {
      const response = await api.post('/strategies/generate', data);
      return response.data;
    } catch (error) {
      throw handleApiError(error);
    }
  },

  execute: async (strategyId: string): Promise<ApiResponse> => {
    try {
      const response = await api.post(`/strategies/${strategyId}/execute`);
      return response.data;
    } catch (error) {
      throw handleApiError(error);
    }
  },

  getZoneHistory: async (
    zone: string,
    params?: { limit?: number; days?: number }
  ): Promise<ApiResponse<ControlStrategy[]>> => {
    try {
      const response = await api.get(`/strategies/history/zone/${zone}`, { params });
      return response.data;
    } catch (error) {
      throw handleApiError(error);
    }
  },
};

export const settingsApi = {
  getSettings: async (profileId: string = 'default'): Promise<ApiResponse<SettingsState>> => {
    try {
      const response = await api.get(`/settings?profileId=${encodeURIComponent(profileId)}`);
      return response.data;
    } catch (error) {
      throw handleApiError(error);
    }
  },

  updateSettings: async (updates: SettingsUpdateRequest): Promise<ApiResponse<SettingsState>> => {
    try {
      const response = await api.put('/settings', updates);
      return response.data;
    } catch (error) {
      throw handleApiError(error);
    }
  },

  resetSettings: async (profileId: string = 'default'): Promise<ApiResponse<SettingsState>> => {
    try {
      const response = await api.post('/settings/reset', { profileId });
      return response.data;
    } catch (error) {
      throw handleApiError(error);
    }
  },

  syncSettings: async (
    profileId: string = 'default',
    syncSource: string = 'frontend'
  ): Promise<ApiResponse<{ lastSyncedAt: string; profileId: string }>> => {
    try {
      const response = await api.post('/settings/sync', { profileId, syncSource });
      return response.data;
    } catch (error) {
      throw handleApiError(error);
    }
  },

  getValidationRules: async (): Promise<ApiResponse<ValidationRules>> => {
    try {
      const response = await api.get('/settings/validation-rules');
      return response.data;
    } catch (error) {
      throw handleApiError(error);
    }
  },

  validateField: (
    field: string,
    value: unknown,
    rules?: ValidationRules
  ): { valid: boolean; error?: string } => {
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

    const rule = rules[mapping.section]?.[mapping.key as keyof typeof rules[typeof mapping.section]] as
      | ValidationRule
      | undefined;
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
  },
};

export const healthApi = {
  check: async (): Promise<{ status: string; timestamp: string }> => {
    try {
      const response = await api.get('/health');
      return response.data;
    } catch (error) {
      throw handleApiError(error);
    }
  },
};

export class RequestGuard {
  private inProgress: Set<string> = new Set();

  isInProgress(key: string): boolean {
    return this.inProgress.has(key);
  }

  tryAcquire(key: string): boolean {
    if (this.inProgress.has(key)) {
      console.warn(`Request guard: request "${key}" is already in progress`);
      return false;
    }
    this.inProgress.add(key);
    return true;
  }

  release(key: string): void {
    this.inProgress.delete(key);
  }

  async execute<T>(key: string, fn: () => Promise<T>): Promise<T> {
    if (!this.tryAcquire(key)) {
      throw new Error(`Request "${key}" is already in progress`);
    }

    try {
      const result = await fn();
      return result;
    } finally {
      this.release(key);
    }
  }

  wrap<T>(key: string, fn: () => Promise<T>): () => Promise<T> {
    return async () => {
      return this.execute(key, fn);
    };
  }
}

export const globalRequestGuard = new RequestGuard();

export function createSafeRequest<T>(
  key: string,
  fn: () => Promise<T>,
  options?: {
    onError?: (error: ApiError) => void;
    onSuccess?: (data: T) => void;
    onFinally?: () => void;
  }
): () => Promise<{ data: T | null; error: ApiError | null; isCancelled: boolean }> {
  return async () => {
    if (!globalRequestGuard.tryAcquire(key)) {
      return { data: null, error: null, isCancelled: false };
    }

    try {
      const data = await fn();
      options?.onSuccess?.(data);
      return { data, error: null, isCancelled: false };
    } catch (error) {
      if (isCancelledError(error)) {
        return { data: null, error: null, isCancelled: true };
      }
      const apiError = handleApiError(error);
      options?.onError?.(apiError);
      return { data: null, error: apiError, isCancelled: false };
    } finally {
      globalRequestGuard.release(key);
      options?.onFinally?.();
    }
  };
}

export function cancelAllRequests(): void {
  pendingRequests.forEach((controller) => {
    controller.abort();
  });
  pendingRequests.clear();
}

export function cancelRequest(key: string): void {
  const controller = pendingRequests.get(key);
  if (controller) {
    controller.abort();
    pendingRequests.delete(key);
  }
}

export { wrapApiCall, isCancelledError, handleApiError };
export default api;
