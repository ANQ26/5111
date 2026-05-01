import { useState } from 'react';
import {
  TrendingUp,
  TrendingDown,
  Zap,
  Sun,
  Wind,
  Droplets,
  Thermometer,
} from 'lucide-react';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Title,
  Tooltip,
  Legend,
  Filler,
} from 'chart.js';
import { Line, Bar } from 'react-chartjs-2';

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Title,
  Tooltip,
  Legend,
  Filler
);

export default function Analytics() {
  const [selectedPeriod, setSelectedPeriod] = useState<'24h' | '7d' | '30d'>('24h');

  const labels24h = Array.from({ length: 24 }, (_, i) => `${i}:00`);
  const labels7d = ['周一', '周二', '周三', '周四', '周五', '周六', '周日'];
  const labels30d = Array.from({ length: 30 }, (_, i) => `${i + 1}日`);

  const labels = selectedPeriod === '24h' ? labels24h : selectedPeriod === '7d' ? labels7d : labels30d;

  const generateData = (length: number, base: number, variance: number) =>
    Array.from({ length }, () => base + (Math.random() - 0.5) * variance);

  const temperatureData = generateData(labels.length, 24, 4);
  const humidityData = generateData(labels.length, 50, 15);
  const energyData = generateData(labels.length, 1200, 400);

  const tempChartData = {
    labels,
    datasets: [
      {
        label: '平均温度 (°C)',
        data: temperatureData,
        borderColor: '#22c55e',
        backgroundColor: 'rgba(34, 197, 94, 0.1)',
        fill: true,
        tension: 0.4,
        pointRadius: 0,
        pointHoverRadius: 6,
        borderWidth: 2,
      },
      {
        label: '目标温度 (°C)',
        data: Array(labels.length).fill(24),
        borderColor: '#94a3b8',
        backgroundColor: 'transparent',
        borderDash: [5, 5],
        fill: false,
        tension: 0,
        pointRadius: 0,
        borderWidth: 2,
      },
    ],
  };

  const humidityChartData = {
    labels,
    datasets: [
      {
        label: '湿度 (%)',
        data: humidityData,
        borderColor: '#3b82f6',
        backgroundColor: 'rgba(59, 130, 246, 0.1)',
        fill: true,
        tension: 0.4,
        pointRadius: 0,
        pointHoverRadius: 6,
        borderWidth: 2,
      },
    ],
  };

  const energyChartData = {
    labels,
    datasets: [
      {
        label: '能耗 (W)',
        data: energyData,
        backgroundColor: 'rgba(249, 115, 22, 0.6)',
        borderColor: '#f97316',
        borderWidth: 2,
        borderRadius: 4,
      },
    ],
  };

  const aiSavingsData = {
    labels,
    datasets: [
      {
        label: 'AI节能 (kWh)',
        data: generateData(labels.length, 25, 10),
        backgroundColor: 'rgba(34, 197, 94, 0.6)',
        borderColor: '#22c55e',
        borderWidth: 2,
        borderRadius: 4,
      },
    ],
  };

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    interaction: {
      mode: 'index' as const,
      intersect: false,
    },
    plugins: {
      legend: {
        display: true,
        position: 'top' as const,
        labels: {
          usePointStyle: true,
          padding: 20,
        },
      },
    },
    scales: {
      x: {
        grid: { display: false },
        ticks: { maxTicksLimit: 8 },
      },
      y: {
        grid: { color: 'rgba(0, 0, 0, 0.05)' },
      },
    },
  };

  const stats = [
    {
      title: '平均温度',
      value: '24.2°C',
      change: '+0.3°C',
      trend: 'up',
      icon: Thermometer,
      color: 'text-orange-500',
      bg: 'bg-orange-50',
    },
    {
      title: '平均湿度',
      value: '51.8%',
      change: '-2.1%',
      trend: 'down',
      icon: Droplets,
      color: 'text-blue-500',
      bg: 'bg-blue-50',
    },
    {
      title: '总能耗',
      value: '28.5 kWh',
      change: '-12.3%',
      trend: 'down',
      icon: Zap,
      color: 'text-orange-500',
      bg: 'bg-orange-50',
    },
    {
      title: 'AI节能',
      value: '+15.3%',
      change: '+3.2%',
      trend: 'up',
      icon: TrendingUp,
      color: 'text-green-500',
      bg: 'bg-green-50',
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">数据分析</h1>
          <p className="text-gray-500 mt-1">深入分析环境数据与能耗趋势</p>
        </div>
        <div className="flex bg-gray-100 rounded-lg p-1">
          {(['24h', '7d', '30d'] as const).map((period) => (
            <button
              key={period}
              onClick={() => setSelectedPeriod(period)}
              className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
                selectedPeriod === period
                  ? 'bg-white text-primary-600 shadow-sm'
                  : 'text-gray-600 hover:text-gray-800'
              }`}
            >
              {period === '24h' ? '24小时' : period === '7d' ? '7天' : '30天'}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((stat) => (
          <div key={stat.title} className="metric-card p-5">
            <div className="flex items-start justify-between">
              <div className={`w-10 h-10 rounded-lg ${stat.bg} flex items-center justify-center`}>
                <stat.icon className={`w-5 h-5 ${stat.color}`} />
              </div>
              <span className={`flex items-center gap-1 text-sm ${
                stat.trend === 'up' ? 'text-green-600' : 'text-red-600'
              }`}>
                {stat.trend === 'up' ? (
                  <TrendingUp className="w-4 h-4" />
                ) : (
                  <TrendingDown className="w-4 h-4" />
                )}
                {stat.change}
              </span>
            </div>
            <div className="mt-4">
              <p className="text-2xl font-bold text-gray-800">{stat.value}</p>
              <p className="text-sm text-gray-500 mt-1">{stat.title}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card">
          <div className="card-header">
            <h2 className="text-lg font-semibold text-gray-800">温度趋势分析</h2>
            <p className="text-sm text-gray-500">实际温度与目标温度对比</p>
          </div>
          <div className="card-body">
            <div className="h-80">
              <Line data={tempChartData} options={chartOptions} />
            </div>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <h2 className="text-lg font-semibold text-gray-800">湿度趋势分析</h2>
            <p className="text-sm text-gray-500">环境湿度变化曲线</p>
          </div>
          <div className="card-body">
            <div className="h-80">
              <Line data={humidityChartData} options={chartOptions} />
            </div>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <h2 className="text-lg font-semibold text-gray-800">能耗分析</h2>
            <p className="text-sm text-gray-500">设备能耗统计</p>
          </div>
          <div className="card-body">
            <div className="h-80">
              <Bar data={energyChartData} options={chartOptions} />
            </div>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <h2 className="text-lg font-semibold text-gray-800">AI节能效果</h2>
            <p className="text-sm text-gray-500">强化学习算法节省的能源</p>
          </div>
          <div className="card-body">
            <div className="h-80">
              <Bar data={aiSavingsData} options={chartOptions} />
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card">
          <div className="card-header">
            <h2 className="text-lg font-semibold text-gray-800">舒适度分布</h2>
            <p className="text-sm text-gray-500">各区域舒适度评分</p>
          </div>
          <div className="card-body space-y-4">
            {[
              { zone: 'Zone A - 主会议室', score: 85, color: 'bg-green-500' },
              { zone: 'Zone B - 开放办公区', score: 72, color: 'bg-yellow-500' },
              { zone: 'Zone C - 休息区', score: 91, color: 'bg-green-500' },
              { zone: 'Zone D - 机房', score: 68, color: 'bg-orange-500' },
            ].map((item) => (
              <div key={item.zone} className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-gray-700 font-medium">{item.zone}</span>
                  <span className={`font-bold ${
                    item.score >= 80 ? 'text-green-600' : item.score >= 60 ? 'text-yellow-600' : 'text-red-600'
                  }`}>
                    {item.score}分
                  </span>
                </div>
                <div className="progress-bar">
                  <div
                    className={`progress-fill ${item.color}`}
                    style={{ width: `${item.score}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <h2 className="text-lg font-semibold text-gray-800">控制策略效果统计</h2>
            <p className="text-sm text-gray-500">各类型策略执行效果</p>
          </div>
          <div className="card-body">
            <div className="space-y-4">
              {[
                {
                  type: '规则基控制',
                  count: 156,
                  avgSaving: 8.2,
                  success: 95,
                  icon: Wind,
                },
                {
                  type: 'AI预测控制',
                  count: 89,
                  avgSaving: 18.5,
                  success: 92,
                  icon: Brain,
                },
                {
                  type: '强化学习',
                  count: 45,
                  avgSaving: 25.3,
                  success: 88,
                  icon: Zap,
                },
              ].map((item) => (
                <div key={item.type} className="p-4 bg-gray-50 rounded-lg">
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-white rounded-lg shadow-sm flex items-center justify-center">
                        <item.icon className="w-5 h-5 text-primary-600" />
                      </div>
                      <div>
                        <p className="font-medium text-gray-800">{item.type}</p>
                        <p className="text-xs text-gray-500">{item.count} 次执行</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-lg font-bold text-green-600">+{item.avgSaving}%</p>
                      <p className="text-xs text-gray-500">平均节能</p>
                    </div>
                  </div>
                  <div className="mt-3">
                    <div className="flex justify-between text-xs text-gray-500 mb-1">
                      <span>成功率</span>
                      <span>{item.success}%</span>
                    </div>
                    <div className="progress-bar h-1.5">
                      <div
                        className="progress-fill bg-primary-500"
                        style={{ width: `${item.success}%` }}
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function Brain({ className }: { className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <path d="M12 5a3 3 0 1 0-5.997.125 4 4 0 0 0-2.526 5.77 4 4 0 0 0 .556 6.588 4 4 0 0 0 7.636 2.604 4 4 0 0 0 7.07-2.604 4 4 0 0 0 .557-6.588 4 4 0 0 0-2.526-5.77A3 3 0 1 0 12 5Z" />
      <path d="M9.5 13a2.5 2.5 0 0 1 0-5" />
      <path d="M14.5 8a2.5 2.5 0 0 1 0 5" />
    </svg>
  );
}
