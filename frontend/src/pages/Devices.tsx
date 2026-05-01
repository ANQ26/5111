import { useState } from 'react';
import {
  Cpu,
  Thermometer,
  Wind,
  Sun,
  Blinds,
  Power,
  Settings2,
  Activity,
  RefreshCw,
} from 'lucide-react';
import { useSystemStore } from '@/store';

function getDeviceIcon(type: string) {
  switch (type) {
    case 'sensor':
      return <Thermometer className="w-5 h-5" />;
    case 'ac':
      return <Wind className="w-5 h-5" />;
    case 'ventilation':
      return <Activity className="w-5 h-5" />;
    case 'blind':
      return <Blinds className="w-5 h-5" />;
    case 'heater':
      return <Thermometer className="w-5 h-5" />;
    default:
      return <Cpu className="w-5 h-5" />;
  }
}

function getDeviceTypeLabel(type: string): string {
  switch (type) {
    case 'sensor':
      return '传感器';
    case 'ac':
      return '空调';
    case 'ventilation':
      return '新风系统';
    case 'blind':
      return '遮阳帘';
    case 'heater':
      return '加热器';
    default:
      return '设备';
  }
}

const mockDevices = [
  {
    deviceId: 'ESP32-001',
    name: '环境传感器-主会议室',
    type: 'sensor' as const,
    location: { room: '主会议室', zone: 'zone-a', x: 0, y: 0 },
    status: 'online' as const,
    currentState: { temperature: 24.5, humidity: 52, light: 650 },
    autoMode: true,
    energyConsumption: 0,
    lastUpdate: new Date().toISOString(),
  },
  {
    deviceId: 'AC-001',
    name: '中央空调-1号机组',
    type: 'ac' as const,
    location: { room: '主会议室', zone: 'zone-a', x: 0, y: 0 },
    status: 'online' as const,
    currentState: { mode: 'cool', targetTemp: 24, fanSpeed: 'auto' },
    autoMode: true,
    energyConsumption: 1250,
    lastUpdate: new Date().toISOString(),
  },
  {
    deviceId: 'VENT-001',
    name: '新风系统-主区',
    type: 'ventilation' as const,
    location: { room: '主会议室', zone: 'zone-a', x: 0, y: 0 },
    status: 'online' as const,
    currentState: { speed: 'low', filterStatus: 85 },
    autoMode: true,
    energyConsumption: 150,
    lastUpdate: new Date().toISOString(),
  },
  {
    deviceId: 'BLIND-001',
    name: '遮阳帘-南窗',
    type: 'blind' as const,
    location: { room: '主会议室', zone: 'zone-a', x: 0, y: 0 },
    status: 'online' as const,
    currentState: { position: 30 },
    autoMode: true,
    energyConsumption: 5,
    lastUpdate: new Date().toISOString(),
  },
  {
    deviceId: 'ESP32-002',
    name: '环境传感器-开放办公区',
    type: 'sensor' as const,
    location: { room: '开放办公区', zone: 'zone-b', x: 0, y: 0 },
    status: 'online' as const,
    currentState: { temperature: 25.2, humidity: 48, light: 820 },
    autoMode: true,
    energyConsumption: 0,
    lastUpdate: new Date().toISOString(),
  },
  {
    deviceId: 'AC-002',
    name: '中央空调-2号机组',
    type: 'ac' as const,
    location: { room: '开放办公区', zone: 'zone-b', x: 0, y: 0 },
    status: 'offline' as const,
    currentState: { mode: 'off', targetTemp: 24 },
    autoMode: true,
    energyConsumption: 0,
    lastUpdate: new Date(Date.now() - 3600000).toISOString(),
  },
];

export default function Devices() {
  const { devices, setSelectedZone, selectedZone } = useSystemStore();
  const [filterType, setFilterType] = useState<string>('all');
  const [filterZone, setFilterZone] = useState<string>('all');

  const displayDevices = devices.length > 0 ? devices : mockDevices;

  const filteredDevices = displayDevices.filter((device) => {
    const matchType = filterType === 'all' || device.type === filterType;
    const matchZone = filterZone === 'all' || device.location?.zone === filterZone;
    return matchType && matchZone;
  });

  const zones = [...new Set(displayDevices.map((d) => d.location?.zone).filter(Boolean))];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">设备管理</h1>
          <p className="text-gray-500 mt-1">管理和监控所有已注册的智能设备</p>
        </div>
        <button className="btn btn-primary">
          <RefreshCw className="w-4 h-4 mr-2" />
          刷新状态
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-4 p-4 bg-white rounded-xl border border-gray-100 shadow-sm">
        <div className="flex items-center gap-2">
          <span className="text-sm text-gray-500">设备类型:</span>
          <select
            value={filterType}
            onChange={(e) => setFilterType(e.target.value)}
            className="px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
          >
            <option value="all">全部</option>
            <option value="sensor">传感器</option>
            <option value="ac">空调</option>
            <option value="ventilation">新风系统</option>
            <option value="blind">遮阳帘</option>
            <option value="heater">加热器</option>
          </select>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-sm text-gray-500">区域:</span>
          <select
            value={filterZone}
            onChange={(e) => {
              setFilterZone(e.target.value);
              if (e.target.value !== 'all') {
                setSelectedZone(e.target.value);
              }
            }}
            className="px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
          >
            <option value="all">全部区域</option>
            {zones.map((zone) => (
              <option key={zone} value={zone}>
                {zone.toUpperCase()}
              </option>
            ))}
          </select>
        </div>

        <div className="ml-auto flex items-center gap-4 text-sm">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-green-500" />
            <span className="text-gray-600">
              在线: {filteredDevices.filter((d) => d.status === 'online').length}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-gray-400" />
            <span className="text-gray-600">
              离线: {filteredDevices.filter((d) => d.status === 'offline').length}
            </span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredDevices.map((device) => (
          <div key={device.deviceId} className="card hover:shadow-md transition-shadow">
            <div className="card-header">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div
                    className={`w-10 h-10 rounded-lg flex items-center justify-center ${
                      device.status === 'online'
                        ? 'bg-green-100 text-green-600'
                        : 'bg-gray-100 text-gray-400'
                    }`}
                  >
                    {getDeviceIcon(device.type)}
                  </div>
                  <div>
                    <h3 className="font-medium text-gray-800">{device.name}</h3>
                    <p className="text-xs text-gray-500">
                      {getDeviceTypeLabel(device.type)} · {device.location?.room}
                    </p>
                  </div>
                </div>
                <span className={`status-badge ${
                  device.status === 'online'
                    ? 'status-online'
                    : device.status === 'error'
                    ? 'status-error'
                    : 'status-offline'
                }`}>
                  {device.status === 'online' ? '在线' : device.status === 'error' ? '异常' : '离线'}
                </span>
              </div>
            </div>

            <div className="card-body space-y-4">
              <div>
                <h4 className="text-xs font-medium text-gray-400 uppercase tracking-wider mb-2">
                  设备状态
                </h4>
                <div className="grid grid-cols-2 gap-3">
                  {Object.entries(device.currentState).map(([key, value]) => (
                    <div key={key} className="p-2 bg-gray-50 rounded-lg">
                      <p className="text-xs text-gray-500 capitalize">{key}</p>
                      <p className="text-sm font-medium text-gray-800">
                        {typeof value === 'number'
                          ? key === 'targetTemp'
                            ? `${value}°C`
                            : key === 'position'
                            ? `${value}%`
                            : key === 'filterStatus'
                            ? `${value}%`
                            : value
                          : String(value)}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              {device.type !== 'sensor' && (
                <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                  <div className="flex items-center gap-2">
                    <Settings2 className="w-4 h-4 text-gray-500" />
                    <span className="text-sm text-gray-600">自动模式</span>
                  </div>
                  <div className={`w-10 h-6 rounded-full relative cursor-pointer transition-colors ${
                    device.autoMode ? 'bg-green-500' : 'bg-gray-300'
                  }`}>
                    <div className={`absolute top-1 w-4 h-4 bg-white rounded-full transition-transform ${
                      device.autoMode ? 'translate-x-5' : 'translate-x-1'
                    }`} />
                  </div>
                </div>
              )}

              <div className="flex items-center justify-between pt-3 border-t border-gray-100">
                <div className="flex items-center gap-2 text-sm">
                  {device.energyConsumption > 0 ? (
                    <>
                      <Power className="w-4 h-4 text-orange-500" />
                      <span className="text-gray-600">
                        能耗: {device.energyConsumption} W
                      </span>
                    </>
                  ) : (
                    <span className="text-gray-400 text-xs">
                      最后更新: {new Date(device.lastUpdate).toLocaleTimeString('zh-CN')}
                    </span>
                  )}
                </div>
                <button className="text-sm text-primary-600 hover:text-primary-700 font-medium">
                  详情 →
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {filteredDevices.length === 0 && (
        <div className="card">
          <div className="card-body py-16 text-center">
            <Cpu className="w-16 h-16 text-gray-300 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-600 mb-2">暂无设备</h3>
            <p className="text-gray-400">没有匹配当前筛选条件的设备</p>
          </div>
        </div>
      )}
    </div>
  );
}
