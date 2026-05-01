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
}

const initialState: SystemState = {
  sensorData: [],
  latestSensorData: null,
  devices: [],
  strategies: [],
  connected: false,
  selectedZone: 'zone-a',
  notifications: [],
};

export const useSystemStore = create<SystemState & SystemActions>()(
  persist(
    (set) => ({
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
    }),
    {
      name: 'urban-microclimate-storage',
      partialize: (state) => ({
        selectedZone: state.selectedZone,
      }),
    }
  )
);
