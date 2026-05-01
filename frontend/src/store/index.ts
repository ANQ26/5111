import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export interface SensorData {
  _id: string;
  deviceId: string;
  timestamp: string;
  temperature: number;
  humidity: number;
  lightLevel: number;
  airQuality: {
    pm25: number;
    pm10: number;
    co2: number;
    tvoc: number;
  };
  semanticTags: string[];
}

export interface Device {
  _id: string;
  deviceId: string;
  name: string;
  type: 'sensor' | 'ac' | 'ventilation' | 'blind' | 'heater';
  location: {
    room: string;
    zone: string;
    x: number;
    y: number;
  };
  status: 'online' | 'offline' | 'error';
  currentState: Record<string, unknown>;
  autoMode: boolean;
  energyConsumption: number;
  lastUpdate: string;
}

export interface ControlStrategy {
  _id: string;
  strategyId: string;
  timestamp: string;
  generatedBy: 'rule-based' | 'ai-prediction' | 'reinforcement-learning';
  targetZone: string;
  environmentContext: {
    currentTemp: number;
    currentHumidity: number;
    currentLight: number;
    airQuality: {
      pm25: number;
      co2: number;
    };
  };
  weatherForecast?: {
    forecastTemp: number;
    forecastHumidity: number;
    forecastCondition: string;
    forecastTime: string;
  };
  deviceActions: {
    deviceId: string;
    deviceType: string;
    action: string;
    parameters: Record<string, unknown>;
    priority: number;
  }[];
  objectives: {
    comfortScore: number;
    energyEfficiency: number;
    predictedSaving: number;
  };
  status: 'pending' | 'executing' | 'completed' | 'failed' | 'canceled';
  executionResult?: {
    executedAt: string;
    actualSaving: number;
    comfortImprovement: number;
  };
}

export interface ServerConfig {
  serverUrl: string;
}

export interface BehaviorPreferences {
  autoMode: boolean;
  notifications: boolean;
  energyOptimization: boolean;
}

export interface ComfortParams {
  targetTemp: number;
  targetHumidity: number;
  targetLight: number;
  co2Threshold: number;
}

export interface ReinforcementLearningParams {
  learningRate: number;
  explorationRate: number;
  discountFactor: number;
}

export interface SettingsState {
  profileId: string;
  profileName: string;
  serverConfig: ServerConfig;
  behaviorPreferences: BehaviorPreferences;
  comfortParams: ComfortParams;
  reinforcementLearning: ReinforcementLearningParams;
  lastSyncedAt: string | null;
  updatedAt: string | null;
}

export interface ValidationError {
  field: string;
  message: string;
}

export interface SettingsStatus {
  loading: boolean;
  saving: boolean;
  error: string | null;
  validationErrors: ValidationError[];
  networkError: boolean;
  lastSaved: boolean;
}

interface SystemState {
  sensorData: SensorData[];
  latestSensorData: SensorData | null;
  devices: Device[];
  strategies: ControlStrategy[];
  connected: boolean;
  selectedZone: string;
  notifications: {
    id: string;
    message: string;
    type: 'info' | 'warning' | 'success' | 'error';
    timestamp: string;
  }[];
  settings: SettingsState;
  settingsStatus: SettingsStatus;
}

interface SystemActions {
  setSensorData: (data: SensorData[]) => void;
  addSensorData: (data: SensorData) => void;
  setLatestSensorData: (data: SensorData) => void;
  setDevices: (devices: Device[]) => void;
  updateDevice: (device: Device) => void;
  setStrategies: (strategies: ControlStrategy[]) => void;
  addStrategy: (strategy: ControlStrategy) => void;
  setConnected: (connected: boolean) => void;
  setSelectedZone: (zone: string) => void;
  addNotification: (notification: Omit<SystemState['notifications'][0], 'id' | 'timestamp'>) => void;
  clearNotifications: () => void;
  
  setSettings: (settings: Partial<SettingsState>) => void;
  setServerConfig: (config: Partial<ServerConfig>) => void;
  setBehaviorPreferences: (prefs: Partial<BehaviorPreferences>) => void;
  setComfortParams: (params: Partial<ComfortParams>) => void;
  setReinforcementLearningParams: (params: Partial<ReinforcementLearningParams>) => void;
  resetSettingsToDefault: () => void;
  setSettingsStatus: (status: Partial<SettingsStatus>) => void;
  clearValidationErrors: () => void;
  clearSettingsError: () => void;
  setNetworkError: (isError: boolean) => void;
  syncSettings: (data: SettingsState) => void;
}

export const DEFAULT_SETTINGS: SettingsState = {
  profileId: 'default',
  profileName: '默认配置',
  serverConfig: {
    serverUrl: 'http://localhost:3000'
  },
  behaviorPreferences: {
    autoMode: true,
    notifications: true,
    energyOptimization: true
  },
  comfortParams: {
    targetTemp: 24,
    targetHumidity: 50,
    targetLight: 500,
    co2Threshold: 1000
  },
  reinforcementLearning: {
    learningRate: 0.1,
    explorationRate: 0.1,
    discountFactor: 0.9
  },
  lastSyncedAt: null,
  updatedAt: null
};

const DEFAULT_SETTINGS_STATUS: SettingsStatus = {
  loading: false,
  saving: false,
  error: null,
  validationErrors: [],
  networkError: false,
  lastSaved: false
};

const initialState: SystemState = {
  sensorData: [],
  latestSensorData: null,
  devices: [],
  strategies: [],
  connected: false,
  selectedZone: 'zone-a',
  notifications: [],
  settings: DEFAULT_SETTINGS,
  settingsStatus: DEFAULT_SETTINGS_STATUS
};

export const useSystemStore = create<SystemState & SystemActions>()(
  persist(
    (set, get) => ({
      ...initialState,
      
      setSensorData: (data) => set({ sensorData: data }),
      
      addSensorData: (data) =>
        set((state) => ({
          sensorData: [data, ...state.sensorData].slice(0, 100),
          latestSensorData: data,
        })),
      
      setLatestSensorData: (data) => set({ latestSensorData: data }),
      
      setDevices: (devices) => set({ devices }),
      
      updateDevice: (device) =>
        set((state) => ({
          devices: state.devices.map((d) =>
            d.deviceId === device.deviceId ? device : d
          ),
        })),
      
      setStrategies: (strategies) => set({ strategies }),
      
      addStrategy: (strategy) =>
        set((state) => ({
          strategies: [strategy, ...state.strategies].slice(0, 50),
        })),
      
      setConnected: (connected) => set({ connected }),
      
      setSelectedZone: (zone) => set({ selectedZone: zone }),
      
      addNotification: (notification) =>
        set((state) => ({
          notifications: [
            {
              ...notification,
              id: Date.now().toString(),
              timestamp: new Date().toISOString(),
            },
            ...state.notifications,
          ].slice(0, 20),
        })),
      
      clearNotifications: () => set({ notifications: [] }),
      
      setSettings: (settings) =>
        set((state) => ({
          settings: {
            ...state.settings,
            ...settings
          }
        })),
      
      setServerConfig: (config) =>
        set((state) => ({
          settings: {
            ...state.settings,
            serverConfig: {
              ...state.settings.serverConfig,
              ...config
            }
          }
        })),
      
      setBehaviorPreferences: (prefs) =>
        set((state) => ({
          settings: {
            ...state.settings,
            behaviorPreferences: {
              ...state.settings.behaviorPreferences,
              ...prefs
            }
          }
        })),
      
      setComfortParams: (params) =>
        set((state) => ({
          settings: {
            ...state.settings,
            comfortParams: {
              ...state.settings.comfortParams,
              ...params
            }
          }
        })),
      
      setReinforcementLearningParams: (params) =>
        set((state) => ({
          settings: {
            ...state.settings,
            reinforcementLearning: {
              ...state.settings.reinforcementLearning,
              ...params
            }
          }
        })),
      
      resetSettingsToDefault: () =>
        set({
          settings: { ...DEFAULT_SETTINGS },
          settingsStatus: {
            ...DEFAULT_SETTINGS_STATUS
          }
        }),
      
      setSettingsStatus: (status) =>
        set((state) => ({
          settingsStatus: {
            ...state.settingsStatus,
            ...status
          }
        })),
      
      clearValidationErrors: () =>
        set((state) => ({
          settingsStatus: {
            ...state.settingsStatus,
            validationErrors: []
          }
        })),
      
      clearSettingsError: () =>
        set((state) => ({
          settingsStatus: {
            ...state.settingsStatus,
            error: null,
            validationErrors: []
          }
        })),
      
      setNetworkError: (isError) =>
        set((state) => ({
          settingsStatus: {
            ...state.settingsStatus,
            networkError: isError
          }
        })),
      
      syncSettings: (data) =>
        set((state) => ({
          settings: {
            ...state.settings,
            ...data
          }
        }))
    }),
    {
      name: 'urban-microclimate-storage',
      partialize: (state) => ({
        selectedZone: state.selectedZone,
        settings: state.settings
      }),
      merge: (persistedState, currentState) => {
        const persisted = persistedState as Record<string, unknown>;
        return {
          ...currentState,
          selectedZone: persisted.selectedZone as string ?? currentState.selectedZone,
          settings: persisted.settings ? {
            ...currentState.settings,
            ...(persisted.settings as Partial<SettingsState>)
          } : currentState.settings
        };
      }
    }
  )
);
