import { useEffect, useState } from 'react';
import {
  Thermometer,
  Droplets,
  Sun,
  Wind,
  Gauge,
  Zap,
  TrendingUp,
  TrendingDown,
} from 'lucide-react';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  Filler,
  ArcElement,
} from 'chart.js';
import { Line, Doughnut } from 'react-chartjs-2';
import { useSystemStore } from '@/store';

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  Filler,
  ArcElement
);

function getTemperatureColor(temp: number): string {
  if (temp < 18) return 'text-climate-cold';
  if (temp < 22) return 'text-climate-cool';
  if (temp <= 26) return 'text-climate-comfortable';
  if (temp <= 30) return 'text-climate-warm';
  return 'text-climate-hot';
}

function getHumidityColor(humidity: number): string {
  if (humidity < 30) return 'text-orange-500';
  if (humidity < 40) return 'text-yellow-500';
  if (humidity <= 60) return 'text-climate-comfortable';
  if (humidity <= 70) return 'text-blue-400';
  return 'text-blue-600';
}

function getAirQualityLevel(co2: number): { label: string; color: string; level: string } {
  if (co2 <= 600) return { label: '优', color: 'bg-green-500', level: 'excellent' };
  if (co2 <= 1000) return { label: '良', color: 'bg-yellow-500', level: 'good' };
  if (co2 <= 1500) return { label: '中', color: 'bg-orange-500', level: 'moderate' };
  return { label: '差', color: 'bg-red-500', level: 'poor' };
}

export default function Dashboard() {
  const { latestSensorData, sensorData, devices, selectedZone } = useSystemStore();
  const [historicalData, setHistoricalData] = useState<{
    labels: string[];
    temperatures: number[];
    humidities: number[];
  }>({ labels: [], temperatures: [], humidities: [] });

  useEffect(() => {
    const labels: string[] = [];
    const temps: number[] = [];
    const humids: number[] = [];

    for (let i = 23; i >= 0; i--) {
      const hour = new Date();
      hour.setHours(hour.getHours() - i);
      labels.push(`${hour.getHours()}:00`);
      temps.push(22 + Math.sin(i / 4) * 4 + Math.random() * 2);
      humids.push(50 + Math.cos(i / 6) * 15 + Math.random() * 5);
    }

    setHistoricalData({ labels, temperatures: temps, humidities: humids });
  }, []);

  const temp = latestSensorData?.temperature ?? 24.5;
  const humidity = latestSensorData?.humidity ?? 52;
  const lightLevel = latestSensorData?.lightLevel ?? 650;
  const co2 = latestSensorData?.airQuality?.co2 ?? 580;
  const pm25 = latestSensorData?.airQuality?.pm25 ?? 12;

  const airQuality = getAirQualityLevel(co2);

  const comfortScore = Math.min(
    100,
    Math.max(
      0,
      50 +
        (Math.abs(temp - 24) < 2 ? 20 : Math.abs(temp - 24) < 4 ? 10 : 0) +
        (Math.abs(humidity - 50) < 10 ? 15 : Math.abs(humidity - 50) < 20 ? 7 : 0) +
        (co2 < 800 ? 15 : co2 < 1000 ? 7 : 0)
  );

  const lineChartData = {
    labels: historicalData.labels,
    datasets: [
      {
        label: '温度 (°C)',
        data: historicalData.temperatures,
        borderColor: '#22c55e',
        backgroundColor: 'rgba(34, 197, 94, 0.1)',
        fill: true,
        tension: 0.4,
        pointRadius: 0,
        pointHoverRadius: 6,
        borderWidth: 2,
      },
      {
        label: '湿度 (%)',
        data: historicalData.humidities,
        borderColor: '#3b82f6',
        backgroundColor: 'rgba(59, 130, 246, 0.1)',
        fill: true,
        tension: 0.4,
        pointRadius: 0,
        pointHoverRadius: 6,
        borderWidth: 2,
        yAxisID: 'y1',
      },
    ],
  };

  const lineChartOptions = {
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
      tooltip: {
        backgroundColor: 'rgba(0, 0, 0, 0.8)',
        padding: 12,
        titleFont: {
          size: 14,
        },
        bodyFont: {
          size: 13,
        },
      },
    },
    scales: {
      x: {
        grid: {
          display: false,
        },
        ticks: {
          maxTicksLimit: 8,
        },
      },
      y: {
        type: 'linear' as const,
        display: true,
        position: 'left' as const,
        grid: {
          color: 'rgba(0, 0, 0, 0.05)',
        },
        title: {
          display: true,
          text: '温度 (°C)',
        },
        min: 15,
        max: 35,
      },
      y1: {
        type: 'linear' as const,
        display: true,
        position: 'right' as const,
        grid: {
          drawOnChartArea: false,
        },
        title: {
          display: true,
          text: '湿度 (%)',
        },
        min: 20,
        max: 80,
      },
    },
  };

  const comfortChartData = {
    labels: ['舒适度', '待优化'],
    datasets: [
      {
        data: [comfortScore, 100 - comfortScore],
        backgroundColor: [
          comfortScore > 70
            ? '#22c55e'
            : comfortScore > 50
            ? '#eab308'
            : '#ef4444',
          '#e5e7eb',
        ],
        borderWidth: 0,
        cutout: '70%',
      },
    ],
  };

  const comfortChartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        display: false,
      },
      tooltip: {
        enabled: false,
      },
    },
  };

  const energyDistribution = {
    labels: ['空调', '新风', '其他'],
    datasets: [
      {
        data: [45, 25, 30],
        backgroundColor: ['#ef4444', '#3b82f6', '#6b7280'],
        borderWidth: 0,
      },
    ],
  };

  const onlineDevices = devices.filter((d) => d.status === 'online').length;
  const totalDevices = Math.max(devices.length, 5);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">数字孪生控制台</h1>
          <p className="text-gray-500 mt-1">实时监控环境状态与智能控制</p>
        </div>
        <div className="flex items-center gap-3">
          <div className="px-4 py-2 bg-primary-50 rounded-lg">
            <span className="text-sm font-medium text-primary-700">当前区域: {selectedZone.toUpperCase()}</span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="metric-card p-5">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-sm text-gray-500">温度</p>
              <p className={`text-3xl font-bold mt-1 ${getTemperatureColor(temp)}`}>
                {temp.toFixed(1)}°C
              </p>
              <p className="text-xs text-gray-400 mt-2 flex items-center gap-1">
                {temp > 26 ? (
                  <><TrendingUp className="w-3 h-3 text-red-500" /><span className="text-red-500">偏高</span></>
                ) : temp < 22 ? (
                  <><TrendingDown className="w-3 h-3 text-blue-500" /><span className="text-blue-500">偏低</span></>
                ) : (
                  <span className="text-green-500">舒适</span>
                )}
              </p>
            </div>
            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-orange-400 to-red-500 flex items-center justify-center">
              <Thermometer className="w-6 h-6 text-white" />
            </div>
          </div>
        </div>

        <div className="metric-card p-5">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-sm text-gray-500">湿度</p>
              <p className={`text-3xl font-bold mt-1 ${getHumidityColor(humidity)}`}>
                {humidity.toFixed(1)}%
              </p>
              <p className="text-xs text-gray-400 mt-2">
                {humidity >= 40 && humidity <= 60 ? (
                  <span className="text-green-500">舒适</span>
                ) : humidity < 40 ? (
                  <span className="text-orange-500">偏干</span>
                ) : (
                  <span className="text-blue-500">偏湿</span>
                )}
              </p>
            </div>
            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-blue-400 to-cyan-500 flex items-center justify-center">
              <Droplets className="w-6 h-6 text-white" />
            </div>
          </div>
        </div>

        <div className="metric-card p-5">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-sm text-gray-500">光照</p>
              <p className="text-3xl font-bold mt-1 text-yellow-600">
                {lightLevel.toLocaleString()}
              </p>
              <p className="text-xs text-gray-400 mt-2">
                {lightLevel > 300 && lightLevel <= 1000 ? (
                  <span className="text-green-500">适宜</span>
                ) : lightLevel > 1000 ? (
                  <span className="text-yellow-500">过亮</span>
                ) : (
                  <span className="text-gray-500">偏暗</span>
                )}
              </p>
            </div>
            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-yellow-400 to-amber-500 flex items-center justify-center">
              <Sun className="w-6 h-6 text-white" />
            </div>
          </div>
        </div>

        <div className="metric-card p-5">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-sm text-gray-500">空气质量</p>
              <div className="flex items-center gap-2 mt-1">
                <p className="text-3xl font-bold text-gray-800">
                  {co2}
                </p>
                <span className={`px-2 py-0.5 ${airQuality.color} text-white text-xs rounded-full font-medium`}>
                  {airQuality.label}
                </span>
              </div>
              <p className="text-xs text-gray-400 mt-2">
                PM2.5: {pm25} μg/m³
              </p>
            </div>
            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-emerald-400 to-teal-500 flex items-center justify-center">
              <Wind className="w-6 h-6 text-white" />
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 card">
          <div className="card-header">
            <h2 className="text-lg font-semibold text-gray-800">环境趋势分析</h2>
            <p className="text-sm text-gray-500">24小时温度与湿度变化</p>
          </div>
          <div className="card-body">
            <div className="h-80">
              <Line data={lineChartData} options={lineChartOptions} />
            </div>
          </div>
        </div>

        <div className="space-y-6">
          <div className="card">
            <div className="card-header">
              <h2 className="text-lg font-semibold text-gray-800">综合舒适度</h2>
            </div>
            <div className="card-body">
              <div className="relative h-48">
                <Doughnut data={comfortChartData} options={comfortChartOptions} />
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-4xl font-bold text-gray-800">{Math.round(comfortScore)}</span>
                  <span className="text-sm text-gray-500">舒适度</span>
                </div>
              </div>
              <div className="mt-4 space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-gray-500">温度适宜度</span>
                  <span className="font-medium">{Math.abs(temp - 24) < 2 ? '优秀' : Math.abs(temp - 24) < 4 ? '良好' : '需调整'}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-500">湿度适宜度</span>
                  <span className="font-medium">{Math.abs(humidity - 50) < 10 ? '优秀' : Math.abs(humidity - 50) < 20 ? '良好' : '需调整'}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-500">空气质量</span>
                  <span className="font-medium">{airQuality.level === 'excellent' ? '优秀' : airQuality.level === 'good' ? '良好' : '需改善'}</span>
                </div>
              </div>
            </div>
          </div>

          <div className="card">
            <div className="card-header">
              <h2 className="text-lg font-semibold text-gray-800">能耗概览</h2>
            </div>
            <div className="card-body space-y-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-green-100 flex items-center justify-center">
                  <Zap className="w-5 h-5 text-green-600" />
                </div>
                <div>
                  <p className="text-sm text-gray-500">预计今日节能</p>
                  <p className="text-lg font-bold text-green-600">+15.3%</p>
                </div>
              </div>
              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-gray-500">在线设备</span>
                  <span className="font-medium">{onlineDevices}/{totalDevices}</span>
                </div>
                <div className="progress-bar">
                  <div 
                    className="progress-fill bg-green-500"
                    style={{ width: `${(onlineDevices / totalDevices) * 100}%` }}
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="card">
          <div className="card-header">
            <h2 className="text-lg font-semibold text-gray-800">实时语义标签</h2>
            <p className="text-sm text-gray-500">基于环境数据的语义分析</p>
          </div>
          <div className="card-body">
            <div className="flex flex-wrap gap-2">
              {[
                { label: '舒适温度', type: 'success' },
                { label: '舒适湿度', type: 'success' },
                { label: '光照充足', type: 'info' },
                { label: '空气质量优', type: 'success' },
                { label: '节能机会', type: 'warning' },
              ].map((tag) => (
                <span
                  key={tag.label}
                  className={`px-3 py-1.5 rounded-full text-sm font-medium ${
                    tag.type === 'success'
                      ? 'bg-green-100 text-green-700'
                      : tag.type === 'warning'
                      ? 'bg-yellow-100 text-yellow-700'
                      : 'bg-blue-100 text-blue-700'
                  }`}
                >
                  {tag.label}
                </span>
              ))}
            </div>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <h2 className="text-lg font-semibold text-gray-800">智能建议</h2>
            <p className="text-sm text-gray-500">基于AI生成的控制策略</p>
          </div>
          <div className="card-body space-y-3">
            <div className="flex items-start gap-3 p-3 bg-green-50 rounded-lg">
              <div className="w-2 h-2 rounded-full bg-green-500 mt-2 flex-shrink-0" />
              <div>
                <p className="text-sm font-medium text-gray-800">环境状态良好</p>
                <p className="text-xs text-gray-500 mt-1">当前温度、湿度均在舒适范围内</p>
              </div>
            </div>
            <div className="flex items-start gap-3 p-3 bg-blue-50 rounded-lg">
              <div className="w-2 h-2 rounded-full bg-blue-500 mt-2 flex-shrink-0" />
              <div>
                <p className="text-sm font-medium text-gray-800">节能建议</p>
                <p className="text-xs text-gray-500 mt-1">建议减少空调运行时间约15%</p>
              </div>
            </div>
            <div className="flex items-start gap-3 p-3 bg-yellow-50 rounded-lg">
              <div className="w-2 h-2 rounded-full bg-yellow-500 mt-2 flex-shrink-0" />
              <div>
                <p className="text-sm font-medium text-gray-800">预测性维护</p>
                <p className="text-xs text-gray-500 mt-1">建议2小时后开启新风</p>
              </div>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <h2 className="text-lg font-semibold text-gray-800">系统状态</h2>
            <p className="text-sm text-gray-500">各模块运行状态</p>
          </div>
          <div className="card-body space-y-3">
            <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
              <span className="text-sm text-gray-700">数据采集</span>
              <span className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
                <span className="text-sm text-green-600">正常</span>
              </span>
            </div>
            <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
              <span className="text-sm text-gray-700">语义分析</span>
              <span className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
                <span className="text-sm text-green-600">正常</span>
              </span>
            </div>
            <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
              <span className="text-sm text-gray-700">策略生成</span>
              <span className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
                <span className="text-sm text-green-600">正常</span>
              </span>
            </div>
            <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
              <span className="text-sm text-gray-700">强化学习</span>
              <span className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-yellow-500" />
                <span className="text-sm text-yellow-600">学习中</span>
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
