import { useEffect, useState, useCallback } from 'react';
import { Routes, Route } from 'react-router-dom';
import { initSocket, disconnectSocket } from './services/socket';
import { deviceApi, strategyApi, sensorApi, globalRequestGuard, handleApiError, isCancelledError, createSafeRequest, cancelAllRequests } from './services/api';
import { useSystemStore } from './store';
import { ErrorBoundary, LoadingState } from './components/common/ErrorBoundary';

import Sidebar from './components/layout/Sidebar';
import Header from './components/layout/Header';
import Dashboard from './pages/Dashboard';
import Devices from './pages/Devices';
import Analytics from './pages/Analytics';
import Strategies from './pages/Strategies';
import Settings from './pages/Settings';

function AppContent() {
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [isLoading, setIsLoading] = useState(true);
  const [initialLoadError, setInitialLoadError] = useState<string | null>(null);
  const { setDevices, setStrategies, setLatestSensorData, addNotification, setConnected } = useSystemStore();

  const loadInitialData = useCallback(async () => {
    setIsLoading(true);
    setInitialLoadError(null);

    const fetchData = async () => {
      const results = await Promise.allSettled([
        (async () => {
          try {
            const result = await sensorApi.getLatestData('ESP32-001');
            if (result?.data) {
              setLatestSensorData(result.data);
            }
          } catch (error) {
            if (!isCancelledError(error)) {
              console.log('Sensor data not available (expected in dev mode)');
            }
          }
        })(),
        
        (async () => {
          try {
            const result = await deviceApi.getAll();
            if (result?.data) {
              setDevices(result.data);
            }
          } catch (error) {
            if (!isCancelledError(error)) {
              console.log('Devices data not available (expected in dev mode)');
            }
          }
        })(),
        
        (async () => {
          try {
            const result = await strategyApi.getAll({ limit: 20 });
            if (result?.data) {
              setStrategies(result.data);
            }
          } catch (error) {
            if (!isCancelledError(error)) {
              console.log('Strategies data not available (expected in dev mode)');
            }
          }
        })(),
      ]);

      const errors = results
        .filter((r): r is PromiseRejectedResult => r.status === 'rejected' && !isCancelledError(r.reason))
        .map(r => handleApiError(r.reason));

      if (errors.length > 0) {
        const networkError = errors.find(e => e.isNetworkError || e.isTimeout);
        if (networkError) {
          setInitialLoadError(networkError.message);
          setConnected(false);
          addNotification({
            message: '无法连接到后端服务，将使用演示模式',
            type: 'warning',
          });
        }
      }
    };

    await fetchData();
    setIsLoading(false);
  }, [setDevices, setStrategies, setLatestSensorData, addNotification, setConnected]);

  useEffect(() => {
    loadInitialData();

    try {
      initSocket();
    } catch (error) {
      console.log('Socket initialization failed (expected in dev mode)');
    }

    return () => {
      cancelAllRequests();
      try {
        disconnectSocket();
      } catch (error) {
        console.log('Socket disconnect failed');
      }
    };
  }, [loadInitialData]);

  const handleRetryLoad = useCallback(() => {
    loadInitialData();
  }, [loadInitialData]);

  if (isLoading) {
    return (
      <div className="flex h-screen bg-gray-50">
        <div className="flex-1 flex items-center justify-center">
          <LoadingState message="正在加载系统..." />
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-screen bg-gray-50">
      <Sidebar isOpen={sidebarOpen} onToggle={() => setSidebarOpen(!sidebarOpen)} />
      
      <div className={`flex-1 flex flex-col overflow-hidden transition-all duration-300 ${
        sidebarOpen ? 'ml-64' : 'ml-16'
      }`}>
        <Header onMenuToggle={() => setSidebarOpen(!sidebarOpen)} />
        
        <main className="flex-1 overflow-y-auto p-6 scrollbar-thin">
          {initialLoadError && (
            <div className="mb-6 bg-yellow-50 border border-yellow-200 rounded-lg p-4">
              <div className="flex items-center justify-between">
                <p className="text-sm text-yellow-700">
                  当前处于离线模式，部分功能可能不可用。
                </p>
                <button
                  onClick={handleRetryLoad}
                  className="btn btn-secondary text-sm"
                >
                  尝试重新连接
                </button>
              </div>
            </div>
          )}

          <ErrorBoundary>
            <Routes>
              <Route path="/" element={<Dashboard />} />
              <Route path="/devices" element={<Devices />} />
              <Route path="/analytics" element={<Analytics />} />
              <Route path="/strategies" element={<Strategies />} />
              <Route path="/settings" element={<Settings />} />
            </Routes>
          </ErrorBoundary>
        </main>
      </div>
    </div>
  );
}

function App() {
  return (
    <ErrorBoundary>
      <AppContent />
    </ErrorBoundary>
  );
}

export default App;
