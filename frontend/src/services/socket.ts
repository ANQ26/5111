import { io, Socket } from 'socket.io-client';
import { useSystemStore } from '@/store';
import type { SensorData, Device, ControlStrategy } from '@/store';

let socket: Socket | null = null;

export const initSocket = (): Socket => {
  if (socket) return socket;

  const serverUrl = import.meta.env.VITE_SOCKET_URL || '';

  socket = io(serverUrl, {
    transports: ['websocket', 'polling'],
    reconnection: true,
    reconnectionDelay: 1000,
    reconnectionDelayMax: 5000,
  });

  setupEventListeners(socket);

  return socket;
};

const setupEventListeners = (socket: Socket) => {
  const { setConnected, addSensorData, updateDevice, addStrategy, addNotification } = useSystemStore.getState();

  socket.on('connect', () => {
    console.log('Socket connected:', socket.id);
    setConnected(true);
    addNotification({
      message: '已连接到服务器',
      type: 'success',
    });
  });

  socket.on('disconnect', () => {
    console.log('Socket disconnected');
    setConnected(false);
    addNotification({
      message: '与服务器的连接已断开',
      type: 'warning',
    });
  });

  socket.on('connect_error', (error: Error) => {
    console.error('Socket connection error:', error);
    setConnected(false);
  });

  socket.on('sensorUpdate', (data: SensorData) => {
    console.log('Received sensor update:', data);
    addSensorData(data);
  });

  socket.on('globalUpdate', (update: { type: string; data: SensorData | Device | ControlStrategy }) => {
    console.log('Global update:', update.type);

    switch (update.type) {
      case 'sensor':
        addSensorData(update.data as SensorData);
        break;
      case 'device':
        updateDevice(update.data as Device);
        break;
      case 'strategy':
        addStrategy(update.data as ControlStrategy);
        break;
    }
  });

  socket.on('notification', (notification: { message: string; type: string }) => {
    addNotification({
      message: notification.message,
      type: notification.type as 'info' | 'warning' | 'success' | 'error',
    });
  });
};

export const joinRoom = (room: string) => {
  if (socket && socket.connected) {
    socket.emit('joinRoom', room);
  }
};

export const leaveRoom = (room: string) => {
  if (socket && socket.connected) {
    socket.emit('leaveRoom', room);
  }
};

export const getSocket = (): Socket | null => socket;

export const disconnectSocket = () => {
  if (socket) {
    socket.disconnect();
    socket = null;
  }
};

export { socket };
