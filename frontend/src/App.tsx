import { useEffect, useState } from 'react';
import { Routes, Route } from 'react-router-dom';
import { initSocket, disconnectSocket } from './services/socket';
import { deviceApi, strategyApi, sensorApi } from './services/api';
import { useSystemStore } from './store';

import Sidebar from './components/layout/Sidebar';
import Header from './components/layout/Header';
import Dashboard from './pages/Dashboard';
import Devices from './pages/Devices';
import Analytics from './pages/Analytics';
import Strategies from './pages/Strategies';
import Settings from './pages/Settings';

function App() {
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const { setDevices, setStrategies, setLatestSensorData, addNotification } = useSystemStore();

  useEffect(() => {
    const init = async () => {
      try {
        const sensorResult = await sensorApi.getLatestData('ESP32-001').catch(() => null);
        if (sensorResult?.data) {
          setLatestSensorData(sensorResult.data);
        }

        const devicesResult = await deviceApi.getAll();
        if (devicesResult?.data) {
          setDevices(devicesResult.data);
        }

        const strategiesResult = await strategyApi.getAll({ limit: 20 });
        if (strategiesResult?.data) {
          setStrategies(strategiesResult.data);
        }
      } catch (error) {
        console.error('Failed to load initial data:', error);
        addNotification({
          message: '无法连接到后端服务，请确保服务已启动',
          type: 'warning',
        });
      }

      initSocket();
    };

    init();

    return () => {
      disconnectSocket();
    };
  }, [setDevices, setStrategies, setLatestSensorData, addNotification]);

  return (
    <div className="flex h-screen bg-gray-50">
      <Sidebar isOpen={sidebarOpen} onToggle={() => setSidebarOpen(!sidebarOpen)} />
      
      <div className={`flex-1 flex flex-col overflow-hidden transition-all duration-300 ${
        sidebarOpen ? 'ml-64' : 'ml-16'
      }`}>
        <Header onMenuToggle={() => setSidebarOpen(!sidebarOpen)} />
        
        <main className="flex-1 overflow-y-auto p-6 scrollbar-thin">
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/devices" element={<Devices />} />
            <Route path="/analytics" element={<Analytics />} />
            <Route path="/strategies" element={<Strategies />} />
            <Route path="/settings" element={<Settings />} />
          </Routes>
        </main>
      </div>
    </div>
  );
}

export default App;
