import { useState } from 'react';
import {
  Brain,
  Zap,
  Play,
  Clock,
  CheckCircle2,
  XCircle,
  AlertCircle,
  Wind,
  Sun,
  Thermometer,
  RefreshCw,
  Plus,
} from 'lucide-react';
import { useSystemStore } from '@/store';

const mockStrategies = [
  {
    strategyId: 'STRAT_1746073200_zone-a',
    timestamp: new Date(Date.now() - 300000).toISOString(),
    generatedBy: 'reinforcement-learning' as const,
    targetZone: 'zone-a',
    environmentContext: {
      currentTemp: 27.5,
      currentHumidity: 52,
      currentLight: 850,
      airQuality: { pm25: 12, co2: 680 },
    },
    weatherForecast: {
      forecastTemp: 29,
      forecastHumidity: 48,
      forecastCondition: 'sunny',
      forecastTime: new Date(Date.now() + 3600000).toISOString(),
    },
    deviceActions: [
      {
        deviceId: 'AC-001',
        deviceType: 'ac',
        action: 'cool',
        parameters: { targetTemp: 24, fanSpeed: 'auto' },
        priority: 2,
      },
      {
        deviceId: 'BLIND-001',
        deviceType: 'blind',
        action: 'close',
        parameters: { percentage: 50 },
        priority: 1,
      },
    ],
    objectives: {
      comfortScore: 92,
      energyEfficiency: 78,
      predictedSaving: 18.5,
    },
    status: 'completed' as const,
    executionResult: {
      executedAt: new Date(Date.now() - 180000).toISOString(),
      actualSaving: 15.2,
      comfortImprovement: 8,
    },
  },
  {
    strategyId: 'STRAT_1746068200_zone-a',
    timestamp: new Date(Date.now() - 3600000).toISOString(),
    generatedBy: 'ai-prediction' as const,
    targetZone: 'zone-a',
    environmentContext: {
      currentTemp: 25.8,
      currentHumidity: 55,
      currentLight: 620,
      airQuality: { pm25: 15, co2: 720 },
    },
    weatherForecast: {
      forecastTemp: 26,
      forecastHumidity: 52,
      forecastCondition: 'partly_cloudy',
      forecastTime: new Date(Date.now() + 3600000).toISOString(),
    },
    deviceActions: [
      {
        deviceId: 'VENT-001',
        deviceType: 'ventilation',
        action: 'low',
        parameters: { duration: 15 },
        priority: 1,
      },
    ],
    objectives: {
      comfortScore: 85,
      energyEfficiency: 88,
      predictedSaving: 12.3,
    },
    status: 'completed' as const,
    executionResult: {
      executedAt: new Date(Date.now() - 3420000).toISOString(),
      actualSaving: 10.8,
      comfortImprovement: 5,
    },
  },
  {
    strategyId: 'STRAT_1746064200_zone-b',
    timestamp: new Date(Date.now() - 7200000).toISOString(),
    generatedBy: 'rule-based' as const,
    targetZone: 'zone-b',
    environmentContext: {
      currentTemp: 23.2,
      currentHumidity: 48,
      currentLight: 450,
      airQuality: { pm25: 8, co2: 580 },
    },
    deviceActions: [
      {
        deviceId: 'AC-002',
        deviceType: 'ac',
        action: 'maintain',
        parameters: {},
        priority: 1,
      },
    ],
    objectives: {
      comfortScore: 95,
      energyEfficiency: 95,
      predictedSaving: 25.0,
    },
    status: 'completed' as const,
    executionResult: {
      executedAt: new Date(Date.now() - 7020000).toISOString(),
      actualSaving: 22.5,
      comfortImprovement: 2,
    },
  },
  {
    strategyId: 'STRAT_1746060200_zone-a',
    timestamp: new Date(Date.now() - 86400000).toISOString(),
    generatedBy: 'reinforcement-learning' as const,
    targetZone: 'zone-a',
    environmentContext: {
      currentTemp: 29.1,
      currentHumidity: 62,
      currentLight: 1200,
      airQuality: { pm25: 25, co2: 950 },
    },
    weatherForecast: {
      forecastTemp: 31,
      forecastHumidity: 58,
      forecastCondition: 'sunny',
      forecastTime: new Date(Date.now() + 3600000).toISOString(),
    },
    deviceActions: [
      {
        deviceId: 'AC-001',
        deviceType: 'ac',
        action: 'pre_cool',
        parameters: { targetTemp: 24, delay: 30 },
        priority: 3,
      },
      {
        deviceId: 'BLIND-001',
        deviceType: 'blind',
        action: 'close',
        parameters: { percentage: 80 },
        priority: 2,
      },
      {
        deviceId: 'VENT-001',
        deviceType: 'ventilation',
        action: 'high',
        parameters: { duration: 30 },
        priority: 1,
      },
    ],
    objectives: {
      comfortScore: 88,
      energyEfficiency: 72,
      predictedSaving: 22.0,
    },
    status: 'completed' as const,
    executionResult: {
      executedAt: new Date(Date.now() - 86220000).toISOString(),
      actualSaving: 19.5,
      comfortImprovement: 12,
    },
  },
];

function getGeneratedByLabel(type: string): { label: string; color: string; bg: string } {
  switch (type) {
    case 'rule-based':
      return { label: '规则基', color: 'text-gray-600', bg: 'bg-gray-100' };
    case 'ai-prediction':
      return { label: 'AI预测', color: 'text-blue-600', bg: 'bg-blue-100' };
    case 'reinforcement-learning':
      return { label: '强化学习', color: 'text-primary-600', bg: 'bg-primary-100' };
    default:
      return { label: type, color: 'text-gray-600', bg: 'bg-gray-100' };
  }
}

function getStatusInfo(
  status: string
): { label: string; color: string; bg: string; icon: typeof CheckCircle2 } {
  switch (status) {
    case 'completed':
      return { label: '已完成', color: 'text-green-600', bg: 'bg-green-100', icon: CheckCircle2 };
    case 'pending':
      return { label: '待执行', color: 'text-yellow-600', bg: 'bg-yellow-100', icon: Clock };
    case 'executing':
      return { label: '执行中', color: 'text-blue-600', bg: 'bg-blue-100', icon: RefreshCw };
    case 'failed':
      return { label: '执行失败', color: 'text-red-600', bg: 'bg-red-100', icon: XCircle };
    default:
      return { label: status, color: 'text-gray-600', bg: 'bg-gray-100', icon: AlertCircle };
  }
}

function getActionLabel(action: string, deviceType: string): string {
  const labels: Record<string, string> = {
    cool: '制冷',
    heat: '制热',
    pre_cool: '预冷',
    pre_heat: '预热',
    open: '打开',
    close: '关闭',
    low: '低速',
    high: '高速',
    on: '开启',
    off: '关闭',
    maintain: '维持',
  };
  return labels[action] || action;
}

export default function Strategies() {
  const { strategies } = useSystemStore();
  const [selectedZone, setSelectedZone] = useState<string>('all');
  const [selectedType, setSelectedType] = useState<string>('all');
  const [showCreateModal, setShowCreateModal] = useState(false);

  const displayStrategies = strategies.length > 0 ? strategies : mockStrategies;

  const filteredStrategies = displayStrategies.filter((s) => {
    const matchZone = selectedZone === 'all' || s.targetZone === selectedZone;
    const matchType = selectedType === 'all' || s.generatedBy === selectedType;
    return matchZone && matchType;
  });

  const zones = [...new Set(displayStrategies.map((s) => s.targetZone))];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">控制策略</h1>
          <p className="text-gray-500 mt-1">管理和执行智能设备控制策略</p>
        </div>
        <button
          onClick={() => setShowCreateModal(true)}
          className="btn btn-primary"
        >
          <Plus className="w-4 h-4 mr-2" />
          生成新策略
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-4 p-4 bg-white rounded-xl border border-gray-100 shadow-sm">
        <div className="flex items-center gap-2">
          <span className="text-sm text-gray-500">区域:</span>
          <select
            value={selectedZone}
            onChange={(e) => setSelectedZone(e.target.value)}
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

        <div className="flex items-center gap-2">
          <span className="text-sm text-gray-500">生成方式:</span>
          <select
            value={selectedType}
            onChange={(e) => setSelectedType(e.target.value)}
            className="px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
          >
            <option value="all">全部方式</option>
            <option value="rule-based">规则基</option>
            <option value="ai-prediction">AI预测</option>
            <option value="reinforcement-learning">强化学习</option>
          </select>
        </div>

        <div className="ml-auto flex items-center gap-6 text-sm">
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-green-500" />
            <span className="text-gray-600">
              已完成: {filteredStrategies.filter((s) => s.status === 'completed').length}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <Zap className="w-4 h-4 text-green-500" />
            <span className="text-gray-600">
              总节能: +
              {filteredStrategies
                .filter((s) => s.executionResult)
                .reduce((sum, s) => sum + (s.executionResult?.actualSaving || 0), 0)
                .toFixed(1)}%
            </span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {[
          {
            title: '规则基控制',
            count: filteredStrategies.filter((s) => s.generatedBy === 'rule-based').length,
            avgSaving: '8.2%',
            icon: Wind,
            color: 'text-gray-600',
            bg: 'bg-gray-50',
          },
          {
            title: 'AI预测控制',
            count: filteredStrategies.filter((s) => s.generatedBy === 'ai-prediction').length,
            avgSaving: '18.5%',
            icon: Brain,
            color: 'text-blue-600',
            bg: 'bg-blue-50',
          },
          {
            title: '强化学习',
            count: filteredStrategies.filter((s) => s.generatedBy === 'reinforcement-learning').length,
            avgSaving: '25.3%',
            icon: Zap,
            color: 'text-primary-600',
            bg: 'bg-primary-50',
          },
        ].map((stat) => (
          <div key={stat.title} className="metric-card p-5">
            <div className="flex items-start justify-between">
              <div className={`w-10 h-10 rounded-lg ${stat.bg} flex items-center justify-center`}>
                <stat.icon className={`w-5 h-5 ${stat.color}`} />
              </div>
              <span className="text-sm text-green-600 font-medium">
                平均节能: {stat.avgSaving}
              </span>
            </div>
            <div className="mt-4">
              <p className="text-2xl font-bold text-gray-800">{stat.count}</p>
              <p className="text-sm text-gray-500 mt-1">{stat.title}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="space-y-4">
        <h2 className="text-lg font-semibold text-gray-800">策略历史</h2>

        {filteredStrategies.length === 0 ? (
          <div className="card">
            <div className="card-body py-16 text-center">
              <Brain className="w-16 h-16 text-gray-300 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-600 mb-2">暂无策略</h3>
              <p className="text-gray-400">没有匹配当前筛选条件的控制策略</p>
            </div>
          </div>
        ) : (
          filteredStrategies.map((strategy) => {
            const generatedBy = getGeneratedByLabel(strategy.generatedBy);
            const status = getStatusInfo(strategy.status);
            const StatusIcon = status.icon;

            return (
              <div key={strategy.strategyId} className="card hover:shadow-md transition-shadow">
                <div className="card-header">
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-4">
                      <div className="flex flex-col">
                        <div className="flex items-center gap-2">
                          <h3 className="font-semibold text-gray-800">
                            {strategy.strategyId}
                          </h3>
                          <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${generatedBy.bg} ${generatedBy.color}`}>
                            {generatedBy.label}
                          </span>
                          <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${status.bg} ${status.color} flex items-center gap-1`}>
                            <StatusIcon className="w-3 h-3" />
                            {status.label}
                          </span>
                        </div>
                        <p className="text-xs text-gray-500 mt-1">
                          目标区域: {strategy.targetZone.toUpperCase()} · 生成时间:{' '}
                          {new Date(strategy.timestamp).toLocaleString('zh-CN')}
                        </p>
                      </div>
                    </div>

                    {strategy.status !== 'completed' && (
                      <button className="btn btn-primary">
                        <Play className="w-4 h-4 mr-2" />
                        执行
                      </button>
                    )}
                  </div>
                </div>

                <div className="card-body">
                  <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    <div>
                      <h4 className="text-xs font-medium text-gray-400 uppercase tracking-wider mb-3">
                        环境上下文
                      </h4>
                      <div className="space-y-2">
                        <div className="flex items-center gap-2 text-sm">
                          <Thermometer className="w-4 h-4 text-orange-500" />
                          <span className="text-gray-600">温度:</span>
                          <span className="font-medium text-gray-800">
                            {strategy.environmentContext.currentTemp}°C
                          </span>
                        </div>
                        <div className="flex items-center gap-2 text-sm">
                          <Sun className="w-4 h-4 text-yellow-500" />
                          <span className="text-gray-600">光照:</span>
                          <span className="font-medium text-gray-800">
                            {strategy.environmentContext.currentLight} lux
                          </span>
                        </div>
                        <div className="flex items-center gap-2 text-sm">
                          <Wind className="w-4 h-4 text-teal-500" />
                          <span className="text-gray-600">CO₂:</span>
                          <span className="font-medium text-gray-800">
                            {strategy.environmentContext.airQuality.co2} ppm
                          </span>
                        </div>
                      </div>
                    </div>

                    <div>
                      <h4 className="text-xs font-medium text-gray-400 uppercase tracking-wider mb-3">
                        设备动作
                      </h4>
                      <div className="space-y-2">
                        {strategy.deviceActions.map((action, idx) => (
                          <div
                            key={idx}
                            className="p-2 bg-gray-50 rounded-lg flex items-center justify-between"
                          >
                            <div className="flex items-center gap-2">
                              <span
                                className={`px-2 py-0.5 rounded text-xs font-medium ${
                                  action.priority >= 2
                                    ? 'bg-red-100 text-red-700'
                                    : 'bg-blue-100 text-blue-700'
                                }`}
                              >
                                P{action.priority}
                              </span>
                              <span className="text-sm text-gray-700">
                                {action.deviceType.toUpperCase()}
                              </span>
                              <span className="text-gray-400">→</span>
                              <span className="text-sm font-medium text-primary-600">
                                {getActionLabel(action.action, action.deviceType)}
                              </span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div>
                      <h4 className="text-xs font-medium text-gray-400 uppercase tracking-wider mb-3">
                        执行结果
                      </h4>
                      <div className="space-y-3">
                        <div>
                          <div className="flex justify-between text-sm mb-1">
                            <span className="text-gray-600">舒适度评分</span>
                            <span className="font-medium text-gray-800">
                              {strategy.objectives.comfortScore}
                            </span>
                          </div>
                          <div className="progress-bar h-1.5">
                            <div
                              className="progress-fill bg-green-500"
                              style={{ width: `${strategy.objectives.comfortScore}%` }}
                            />
                          </div>
                        </div>
                        <div>
                          <div className="flex justify-between text-sm mb-1">
                            <span className="text-gray-600">能效评分</span>
                            <span className="font-medium text-gray-800">
                              {strategy.objectives.energyEfficiency}
                            </span>
                          </div>
                          <div className="progress-bar h-1.5">
                            <div
                              className="progress-fill bg-blue-500"
                              style={{ width: `${strategy.objectives.energyEfficiency}%` }}
                            />
                          </div>
                        </div>
                        {strategy.executionResult && (
                          <div className="pt-3 border-t border-gray-100">
                            <div className="flex justify-between text-sm">
                              <span className="text-gray-600">实际节能</span>
                              <span className="font-bold text-green-600">
                                +{strategy.executionResult.actualSaving}%
                              </span>
                            </div>
                            <div className="flex justify-between text-sm mt-1">
                              <span className="text-gray-600">舒适度改善</span>
                              <span className="font-medium text-gray-800">
                                +{strategy.executionResult.comfortImprovement}
                              </span>
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
