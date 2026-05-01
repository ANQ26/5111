import { useState } from 'react';
import {
  Settings2,
  Server,
  Wifi,
  Cloud,
  Brain,
  Save,
  Bell,
  Shield,
  Thermometer,
  Droplets,
  Sun,
  Wind,
} from 'lucide-react';

export default function Settings() {
  const [serverUrl, setServerUrl] = useState('http://localhost:3000');
  const [autoMode, setAutoMode] = useState(true);
  const [notifications, setNotifications] = useState(true);
  const [energyOptimization, setEnergyOptimization] = useState(true);
  const [targetTemp, setTargetTemp] = useState(24);
  const [targetHumidity, setTargetHumidity] = useState(50);
  const [targetLight, setTargetLight] = useState(500);
  const [co2Threshold, setCo2Threshold] = useState(1000);
  const [learningRate, setLearningRate] = useState(0.1);
  const [explorationRate, setExplorationRate] = useState(0.1);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  const handleSave = () => {
    setSaving(true);
    setTimeout(() => {
      setSaving(false);
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    }, 1000);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">系统设置</h1>
          <p className="text-gray-500 mt-1">配置系统参数和行为偏好</p>
        </div>
        <button
          onClick={handleSave}
          disabled={saving}
          className="btn btn-primary"
        >
          {saving ? (
            <>
              <Server className="w-4 h-4 mr-2 animate-spin" />
              保存中...
            </>
          ) : saved ? (
            <>
              <Save className="w-4 h-4 mr-2" />
              已保存
            </>
          ) : (
            <>
              <Save className="w-4 h-4 mr-2" />
              保存设置
            </>
          )}
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card">
          <div className="card-header">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
                <Server className="w-5 h-5 text-blue-600" />
              </div>
              <div>
                <h2 className="font-semibold text-gray-800">服务端配置</h2>
                <p className="text-sm text-gray-500">配置后端服务连接参数</p>
              </div>
            </div>
          </div>
          <div className="card-body space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                后端服务地址
              </label>
              <input
                type="text"
                value={serverUrl}
                onChange={(e) => setServerUrl(e.target.value)}
                className="w-full px-4 py-2.5 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                placeholder="http://localhost:3000"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                连接状态
              </label>
              <div className="flex items-center gap-2 p-3 bg-green-50 rounded-lg">
                <Wifi className="w-5 h-5 text-green-600" />
                <span className="text-sm text-green-700 font-medium">已连接</span>
              </div>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-green-100 rounded-lg flex items-center justify-center">
                <Settings2 className="w-5 h-5 text-green-600" />
              </div>
              <div>
                <h2 className="font-semibold text-gray-800">行为偏好</h2>
                <p className="text-sm text-gray-500">设置系统自动行为</p>
              </div>
            </div>
          </div>
          <div className="card-body space-y-4">
            <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
              <div className="flex items-center gap-3">
                <Brain className="w-5 h-5 text-primary-600" />
                <div>
                  <p className="font-medium text-gray-800 text-sm">自动模式</p>
                  <p className="text-xs text-gray-500">允许系统自动生成和执行控制策略</p>
                </div>
              </div>
              <div
                onClick={() => setAutoMode(!autoMode)}
                className={`w-12 h-6 rounded-full relative cursor-pointer transition-colors ${
                  autoMode ? 'bg-primary-500' : 'bg-gray-300'
                }`}
              >
                <div
                  className={`absolute top-1 w-4 h-4 bg-white rounded-full transition-transform ${
                    autoMode ? 'translate-x-7' : 'translate-x-1'
                  }`}
                />
              </div>
            </div>

            <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
              <div className="flex items-center gap-3">
                <Bell className="w-5 h-5 text-yellow-600" />
                <div>
                  <p className="font-medium text-gray-800 text-sm">通知提醒</p>
                  <p className="text-xs text-gray-500">接收系统状态变化和策略执行通知</p>
                </div>
              </div>
              <div
                onClick={() => setNotifications(!notifications)}
                className={`w-12 h-6 rounded-full relative cursor-pointer transition-colors ${
                  notifications ? 'bg-primary-500' : 'bg-gray-300'
                }`}
              >
                <div
                  className={`absolute top-1 w-4 h-4 bg-white rounded-full transition-transform ${
                    notifications ? 'translate-x-7' : 'translate-x-1'
                  }`}
                />
              </div>
            </div>

            <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
              <div className="flex items-center gap-3">
                <Cloud className="w-5 h-5 text-teal-600" />
                <div>
                  <p className="font-medium text-gray-800 text-sm">能耗优化</p>
                  <p className="text-xs text-gray-500">启用强化学习能耗优化算法</p>
                </div>
              </div>
              <div
                onClick={() => setEnergyOptimization(!energyOptimization)}
                className={`w-12 h-6 rounded-full relative cursor-pointer transition-colors ${
                  energyOptimization ? 'bg-primary-500' : 'bg-gray-300'
                }`}
              >
                <div
                  className={`absolute top-1 w-4 h-4 bg-white rounded-full transition-transform ${
                    energyOptimization ? 'translate-x-7' : 'translate-x-1'
                  }`}
                />
              </div>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-orange-100 rounded-lg flex items-center justify-center">
                <Thermometer className="w-5 h-5 text-orange-600" />
              </div>
              <div>
                <h2 className="font-semibold text-gray-800">舒适参数</h2>
                <p className="text-sm text-gray-500">设置目标舒适范围</p>
              </div>
            </div>
          </div>
          <div className="card-body space-y-6">
            <div>
              <div className="flex justify-between text-sm mb-2">
                <label className="font-medium text-gray-700 flex items-center gap-2">
                  <Thermometer className="w-4 h-4 text-orange-500" />
                  目标温度
                </label>
                <span className="font-bold text-orange-600">{targetTemp}°C</span>
              </div>
              <input
                type="range"
                min={18}
                max={30}
                value={targetTemp}
                onChange={(e) => setTargetTemp(Number(e.target.value))}
                className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-orange-500"
              />
              <div className="flex justify-between text-xs text-gray-400 mt-1">
                <span>18°C</span>
                <span>24°C</span>
                <span>30°C</span>
              </div>
            </div>

            <div>
              <div className="flex justify-between text-sm mb-2">
                <label className="font-medium text-gray-700 flex items-center gap-2">
                  <Droplets className="w-4 h-4 text-blue-500" />
                  目标湿度
                </label>
                <span className="font-bold text-blue-600">{targetHumidity}%</span>
              </div>
              <input
                type="range"
                min={20}
                max={80}
                value={targetHumidity}
                onChange={(e) => setTargetHumidity(Number(e.target.value))}
                className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-blue-500"
              />
              <div className="flex justify-between text-xs text-gray-400 mt-1">
                <span>20%</span>
                <span>50%</span>
                <span>80%</span>
              </div>
            </div>

            <div>
              <div className="flex justify-between text-sm mb-2">
                <label className="font-medium text-gray-700 flex items-center gap-2">
                  <Sun className="w-4 h-4 text-yellow-500" />
                  目标光照
                </label>
                <span className="font-bold text-yellow-600">{targetLight} lux</span>
              </div>
              <input
                type="range"
                min={100}
                max={2000}
                step={50}
                value={targetLight}
                onChange={(e) => setTargetLight(Number(e.target.value))}
                className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-yellow-500"
              />
              <div className="flex justify-between text-xs text-gray-400 mt-1">
                <span>100 lux</span>
                <span>500 lux</span>
                <span>2000 lux</span>
              </div>
            </div>

            <div>
              <div className="flex justify-between text-sm mb-2">
                <label className="font-medium text-gray-700 flex items-center gap-2">
                  <Wind className="w-4 h-4 text-teal-500" />
                  CO₂阈值
                </label>
                <span className="font-bold text-teal-600">{co2Threshold} ppm</span>
              </div>
              <input
                type="range"
                min={600}
                max={2000}
                step={50}
                value={co2Threshold}
                onChange={(e) => setCo2Threshold(Number(e.target.value))}
                className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-teal-500"
              />
              <div className="flex justify-between text-xs text-gray-400 mt-1">
                <span>600 ppm</span>
                <span>1000 ppm</span>
                <span>2000 ppm</span>
              </div>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-primary-100 rounded-lg flex items-center justify-center">
                <Brain className="w-5 h-5 text-primary-600" />
              </div>
              <div>
                <h2 className="font-semibold text-gray-800">强化学习参数</h2>
                <p className="text-sm text-gray-500">配置AI学习算法参数</p>
              </div>
            </div>
          </div>
          <div className="card-body space-y-6">
            <div>
              <div className="flex justify-between text-sm mb-2">
                <label className="font-medium text-gray-700">学习速率 (α)</label>
                <span className="font-bold text-primary-600">{learningRate}</span>
              </div>
              <input
                type="range"
                min={0.01}
                max={0.5}
                step={0.01}
                value={learningRate}
                onChange={(e) => setLearningRate(Number(e.target.value))}
                className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-primary-500"
              />
              <p className="text-xs text-gray-400 mt-2">
                控制每次学习时更新的幅度。较低的值使学习更稳定，较高的值加速学习。
              </p>
            </div>

            <div>
              <div className="flex justify-between text-sm mb-2">
                <label className="font-medium text-gray-700">探索率 (ε)</label>
                <span className="font-bold text-primary-600">{explorationRate}</span>
              </div>
              <input
                type="range"
                min={0}
                max={0.5}
                step={0.01}
                value={explorationRate}
                onChange={(e) => setExplorationRate(Number(e.target.value))}
                className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-primary-500"
              />
              <p className="text-xs text-gray-400 mt-2">
                控制随机探索新策略的概率。较高的值增加发现更好策略的机会，但可能导致更多能量消耗。
              </p>
            </div>

            <div className="p-4 bg-primary-50 rounded-lg border border-primary-100">
              <div className="flex items-start gap-3">
                <Shield className="w-5 h-5 text-primary-600 mt-0.5 flex-shrink-0" />
                <div>
                  <h4 className="font-medium text-primary-800 text-sm">安全说明</h4>
                  <p className="text-xs text-primary-600 mt-1">
                    这些参数控制强化学习算法的行为。修改前请确保您理解其影响。
                    建议在生产环境中使用默认值。
                  </p>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <button className="btn btn-secondary flex-1">
                重置为默认值
              </button>
              <button className="btn btn-primary flex-1" onClick={handleSave}>
                <Brain className="w-4 h-4 mr-2" />
                应用设置
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
