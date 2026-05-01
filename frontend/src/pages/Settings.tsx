import { useState, useEffect, useCallback, useRef } from 'react';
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
  RefreshCw,
  AlertTriangle,
  CheckCircle,
  XCircle,
  Loader2,
  Trash2,
  X,
  ChevronRight
} from 'lucide-react';
import { useSystemStore, DEFAULT_SETTINGS, type ValidationError, type ValidationRules } from '@/store';
import { settingsApi, type ApiResponse } from '@/services/api';

interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'warning' | 'info';
  message: string;
}

const URL_PATTERN = /^(https?:\/\/)[\w.-]+(?:\.[\w.-]+)+[\w\-._~:/?#[\]@!$&'()*+,;=.]+$/;

function isValidUrl(url: string): boolean {
  if (!url) return false;
  try {
    new URL(url);
    return URL_PATTERN.test(url);
  } catch {
    return false;
  }
}

function formatFieldName(field: string): string {
  const nameMap: Record<string, string> = {
    serverUrl: '服务端地址',
    targetTemp: '目标温度',
    targetHumidity: '目标湿度',
    targetLight: '目标光照',
    co2Threshold: 'CO₂阈值',
    learningRate: '学习速率',
    explorationRate: '探索率',
    discountFactor: '折扣因子'
  };
  return nameMap[field] || field;
}

function ToggleSwitch({
  checked,
  onChange,
  label,
  ariaLabel,
  disabled
}: {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
  ariaLabel: string;
  disabled?: boolean;
}) {
  return (
    <button
      role="switch"
      aria-checked={checked}
      aria-label={ariaLabel}
      tabIndex={0}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onChange(!checked);
        }
      }}
      className={`relative inline-flex h-6 w-12 flex-shrink-0 cursor-pointer items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2 ${
        checked ? 'bg-primary-500' : 'bg-gray-300'
      } ${disabled ? 'opacity-50 cursor-not-allowed' : ''}`}
    >
      <span
        className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow ring-0 transition-transform ${
          checked ? 'translate-x-7' : 'translate-x-1'
        }`}
      />
      <span className="sr-only">{label}</span>
    </button>
  );
}

function RangeSlider({
  value,
  min,
  max,
  step,
  onChange,
  label,
  ariaLabel,
  unit,
  accentColor = 'orange'
}: {
  value: number;
  min: number;
  max: number;
  step?: number;
  onChange: (value: number) => void;
  label: string;
  ariaLabel: string;
  unit: string;
  accentColor?: 'orange' | 'blue' | 'yellow' | 'teal' | 'primary';
}) {
  const colorMap = {
    orange: 'accent-orange-500',
    blue: 'accent-blue-500',
    yellow: 'accent-yellow-500',
    teal: 'accent-teal-500',
    primary: 'accent-primary-500'
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    const stepSize = step || 1;
    if (e.key === 'ArrowRight' || e.key === 'ArrowUp') {
      e.preventDefault();
      const newValue = Math.min(max, value + stepSize);
      onChange(newValue);
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') {
      e.preventDefault();
      const newValue = Math.max(min, value - stepSize);
      onChange(newValue);
    } else if (e.key === 'Home') {
      e.preventDefault();
      onChange(min);
    } else if (e.key === 'End') {
      e.preventDefault();
      onChange(max);
    }
  };

  return (
    <input
      type="range"
      min={min}
      max={max}
      step={step || 1}
      value={value}
      onChange={(e) => onChange(Number(e.target.value))}
      onKeyDown={handleKeyDown}
      aria-valuenow={value}
      aria-valuemin={min}
      aria-valuemax={max}
      aria-label={ariaLabel}
      aria-describedby={`${ariaLabel}-value`}
      className={`w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer ${colorMap[accentColor]} focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-${accentColor}-500`}
    />
  );
}

function ToastContainer({
  toasts,
  onDismiss
}: {
  toasts: ToastMessage[];
  onDismiss: (id: string) => void;
}) {
  if (toasts.length === 0) return null;

  const iconMap = {
    success: <CheckCircle className="w-5 h-5 text-green-500" />,
    error: <XCircle className="w-5 h-5 text-red-500" />,
    warning: <AlertTriangle className="w-5 h-5 text-yellow-500" />,
    info: <Wifi className="w-5 h-5 text-blue-500" />
  };

  const bgMap = {
    success: 'bg-green-50 border-green-200',
    error: 'bg-red-50 border-red-200',
    warning: 'bg-yellow-50 border-yellow-200',
    info: 'bg-blue-50 border-blue-200'
  };

  return (
    <div className="fixed top-4 right-4 z-50 space-y-2 max-w-sm" role="region" aria-label="通知">
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className={`flex items-start gap-3 p-4 rounded-lg border shadow-lg animate-fade-in ${bgMap[toast.type]}`}
          role="alert"
        >
          {iconMap[toast.type]}
          <p className="text-sm text-gray-800 flex-1">{toast.message}</p>
          <button
            onClick={() => onDismiss(toast.id)}
            aria-label="关闭通知"
            className="text-gray-400 hover:text-gray-600 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      ))}
    </div>
  );
}

function NetworkStatusBanner({
  networkError,
  onRetry
}: {
  networkError: boolean;
  onRetry: () => void;
}) {
  if (!networkError) return null;

  return (
    <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-6" role="alert">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <XCircle className="w-5 h-5 text-red-500 flex-shrink-0" />
          <div>
            <h4 className="font-medium text-red-800">网络连接失败</h4>
            <p className="text-sm text-red-600">无法连接到后端服务器。设置将仅保存在本地。</p>
          </div>
        </div>
        <button
          onClick={onRetry}
          className="btn btn-secondary text-sm whitespace-nowrap ml-4"
          aria-label="重试连接"
        >
          <RefreshCw className="w-4 h-4 mr-2" />
          重试
        </button>
      </div>
    </div>
  );
}

function LoadingOverlay({ message }: { message: string }) {
  return (
    <div className="fixed inset-0 bg-black bg-opacity-20 z-40 flex items-center justify-center" aria-busy="true">
      <div className="bg-white rounded-lg shadow-xl p-6 flex items-center gap-4">
        <Loader2 className="w-8 h-8 text-primary-500 animate-spin" />
        <span className="text-gray-700 font-medium">{message}</span>
      </div>
    </div>
  );
}

export default function Settings() {
  const {
    settings,
    settingsStatus,
    connected,
    setServerConfig,
    setBehaviorPreferences,
    setComfortParams,
    setReinforcementLearningParams,
    resetSettingsToDefault,
    setSettingsStatus,
    clearSettingsError,
    setNetworkError,
    clearValidationErrors,
    setSettings,
    addNotification
  } = useSystemStore();

  const [validationRules, setValidationRules] = useState<ValidationRules | null>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [localErrors, setLocalErrors] = useState<ValidationError[]>([]);
  const [isInitializing, setIsInitializing] = useState(true);

  const toastTimeoutRef = useRef<Map<string, NodeJS.Timeout>>(new Map());

  const showToast = useCallback((type: ToastMessage['type'], message: string) => {
    const id = Date.now().toString();
    const newToast: ToastMessage = { id, type, message };
    
    setToasts(prev => [...prev, newToast]);
    
    const timeout = setTimeout(() => {
      dismissToast(id);
    }, 5000);
    
    toastTimeoutRef.current.set(id, timeout);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts(prev => prev.filter(t => t.id !== id));
    const timeout = toastTimeoutRef.current.get(id);
    if (timeout) {
      clearTimeout(timeout);
      toastTimeoutRef.current.delete(id);
    }
  }, []);

  const validateLocalFields = useCallback((): boolean => {
    const errors: ValidationError[] = [];

    if (!isValidUrl(settings.serverConfig.serverUrl)) {
      errors.push({
        field: 'serverUrl',
        message: '请输入有效的URL地址（需要包含 http:// 或 https://）'
      });
    }

    const { comfortParams, reinforcementLearning } = settings;
    
    if (comfortParams.targetTemp < 16 || comfortParams.targetTemp > 35) {
      errors.push({ field: 'targetTemp', message: '目标温度必须在 16°C - 35°C 之间' });
    }
    if (comfortParams.targetHumidity < 10 || comfortParams.targetHumidity > 95) {
      errors.push({ field: 'targetHumidity', message: '目标湿度必须在 10% - 95% 之间' });
    }
    if (comfortParams.targetLight < 50 || comfortParams.targetLight > 5000) {
      errors.push({ field: 'targetLight', message: '目标光照必须在 50 - 5000 lux 之间' });
    }
    if (comfortParams.co2Threshold < 400 || comfortParams.co2Threshold > 5000) {
      errors.push({ field: 'co2Threshold', message: 'CO₂阈值必须在 400 - 5000 ppm 之间' });
    }

    if (reinforcementLearning.learningRate < 0.001 || reinforcementLearning.learningRate > 1) {
      errors.push({ field: 'learningRate', message: '学习速率必须在 0.001 - 1 之间' });
    }
    if (reinforcementLearning.explorationRate < 0 || reinforcementLearning.explorationRate > 1) {
      errors.push({ field: 'explorationRate', message: '探索率必须在 0 - 1 之间' });
    }
    if (reinforcementLearning.discountFactor < 0.1 || reinforcementLearning.discountFactor > 0.999) {
      errors.push({ field: 'discountFactor', message: '折扣因子必须在 0.1 - 0.999 之间' });
    }

    setLocalErrors(errors);
    return errors.length === 0;
  }, [settings]);

  const fetchSettingsFromServer = useCallback(async () => {
    try {
      setSettingsStatus({ loading: true });
      const response = await settingsApi.getSettings();
      
      if (response.success && response.data) {
        setSettings(response.data);
        setNetworkError(false);
      } else {
        setNetworkError(true);
      }
    } catch (error) {
      console.error('Failed to fetch settings:', error);
      setNetworkError(true);
    } finally {
      setSettingsStatus({ loading: false });
    }
  }, [setSettings, setSettingsStatus, setNetworkError]);

  const fetchValidationRules = useCallback(async () => {
    try {
      const response = await settingsApi.getValidationRules();
      if (response.success && response.data) {
        setValidationRules(response.data);
      }
    } catch (error) {
      console.error('Failed to fetch validation rules:', error);
    }
  }, []);

  useEffect(() => {
    const init = async () => {
      setIsInitializing(true);
      await Promise.all([
        fetchSettingsFromServer(),
        fetchValidationRules()
      ]);
      setIsInitializing(false);
    };
    init();
  }, [fetchSettingsFromServer, fetchValidationRules]);

  const handleSave = useCallback(async () => {
    clearSettingsError();
    clearValidationErrors();
    setLocalErrors([]);

    if (!validateLocalFields()) {
      showToast('error', '存在无效的设置值，请检查后重试');
      return;
    }

    setSettingsStatus({ saving: true });

    try {
      const updateData = {
        profileId: settings.profileId,
        serverConfig: settings.serverConfig,
        behaviorPreferences: settings.behaviorPreferences,
        comfortParams: settings.comfortParams,
        reinforcementLearning: settings.reinforcementLearning
      };

      const response = await settingsApi.updateSettings(updateData);

      if (response.success) {
        if (response.data) {
          setSettings({
            ...response.data,
            lastSyncedAt: new Date().toISOString()
          });
        }
        setSettingsStatus({ saving: false, lastSaved: true });
        setNetworkError(false);
        showToast('success', '设置已保存并同步到服务器');
        
        addNotification({
          type: 'success',
          message: '系统设置已更新'
        });

        setTimeout(() => {
          setSettingsStatus({ lastSaved: false });
        }, 3000);
      } else {
        setSettingsStatus({
          saving: false,
          error: response.error || '保存失败',
          validationErrors: response.validationErrors || []
        });
        
        if (response.validationErrors && response.validationErrors.length > 0) {
          showToast('error', `验证失败: ${response.validationErrors[0].message}`);
        } else {
          showToast('error', response.error || '保存失败，请稍后重试');
        }
      }
    } catch (error) {
      console.error('Save settings error:', error);
      setSettingsStatus({
        saving: false,
        error: '网络错误，设置仅保存在本地'
      });
      setNetworkError(true);
      showToast('warning', '网络连接失败，设置已保存在本地');
    }
  }, [
    settings,
    validateLocalFields,
    clearSettingsError,
    clearValidationErrors,
    setSettingsStatus,
    setSettings,
    setNetworkError,
    showToast,
    addNotification
  ]);

  const handleReset = useCallback(async () => {
    const confirmed = window.confirm('确定要将所有设置重置为默认值吗？此操作不可撤销。');
    if (!confirmed) return;

    setSettingsStatus({ saving: true });

    try {
      const response = await settingsApi.resetSettings(settings.profileId);
      
      if (response.success && response.data) {
        resetSettingsToDefault();
        setSettingsStatus({ saving: false });
        setNetworkError(false);
        setLocalErrors([]);
        showToast('success', '设置已重置为默认值');
        
        addNotification({
          type: 'info',
          message: '系统设置已重置为默认值'
        });
      } else {
        showToast('error', response.error || '重置失败');
        setSettingsStatus({ saving: false });
      }
    } catch (error) {
      console.error('Reset settings error:', error);
      resetSettingsToDefault();
      setSettingsStatus({ saving: false });
      setNetworkError(true);
      showToast('warning', '网络连接失败，已本地重置为默认值');
    }
  }, [
    settings.profileId,
    resetSettingsToDefault,
    setSettingsStatus,
    setNetworkError,
    showToast,
    addNotification
  ]);

  const handleRetryConnection = useCallback(async () => {
    await fetchSettingsFromServer();
  }, [fetchSettingsFromServer]);

  const getFieldError = (field: string): string | null => {
    const localError = localErrors.find(e => e.field === field);
    if (localError) return localError.message;

    const serverError = settingsStatus.validationErrors.find(e => e.field === field);
    if (serverError) return serverError.message;

    return null;
  };

  const handleServerUrlChange = (value: string) => {
    setServerConfig({ serverUrl: value });
    if (localErrors.some(e => e.field === 'serverUrl')) {
      setLocalErrors(prev => prev.filter(e => e.field !== 'serverUrl'));
    }
  };

  if (isInitializing || settingsStatus.loading) {
    return (
      <div className="space-y-6">
        <LoadingOverlay message="加载设置中..." />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
      
      {settingsStatus.saving && (
        <LoadingOverlay message="保存设置中..." />
      )}

      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">系统设置</h1>
          <p className="text-gray-500 mt-1">配置系统参数和行为偏好</p>
        </div>
        <div className="flex items-center gap-3">
          {settings.lastSyncedAt && (
            <span className="text-sm text-gray-500">
              最后同步: {new Date(settings.lastSyncedAt).toLocaleString()}
            </span>
          )}
          <button
            onClick={handleSave}
            disabled={settingsStatus.saving}
            aria-disabled={settingsStatus.saving}
            className="btn btn-primary"
          >
            {settingsStatus.saving ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                保存中...
              </>
            ) : settingsStatus.lastSaved ? (
              <>
                <CheckCircle className="w-4 h-4 mr-2" />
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
      </div>

      <NetworkStatusBanner
        networkError={settingsStatus.networkError}
        onRetry={handleRetryConnection}
      />

      {settingsStatus.error && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4" role="alert">
          <div className="flex items-center gap-3">
            <AlertTriangle className="w-5 h-5 text-red-500 flex-shrink-0" />
            <p className="text-sm text-red-700">{settingsStatus.error}</p>
            <button
              onClick={() => clearSettingsError()}
              className="ml-auto text-red-400 hover:text-red-600"
              aria-label="关闭错误提示"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {localErrors.length > 0 && (
        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4" role="alert">
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-yellow-500 flex-shrink-0 mt-0.5" />
            <div>
              <h4 className="font-medium text-yellow-800 mb-2">存在以下问题：</h4>
              <ul className="space-y-1">
                {localErrors.map((error, index) => (
                  <li key={index} className="text-sm text-yellow-700 flex items-center gap-2">
                    <ChevronRight className="w-3 h-3" />
                    <strong>{formatFieldName(error.field)}:</strong> {error.message}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      )}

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
              <label 
                htmlFor="serverUrl"
                className="block text-sm font-medium text-gray-700 mb-2"
              >
                后端服务地址
                <span className="text-gray-400 ml-1">*</span>
              </label>
              <input
                id="serverUrl"
                type="url"
                value={settings.serverConfig.serverUrl}
                onChange={(e) => handleServerUrlChange(e.target.value)}
                onBlur={() => validateLocalFields()}
                aria-describedby="serverUrl-error"
                aria-invalid={!!getFieldError('serverUrl')}
                className={`w-full px-4 py-2.5 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent ${
                  getFieldError('serverUrl')
                    ? 'border-red-300 bg-red-50'
                    : 'border-gray-200'
                }`}
                placeholder="http://localhost:3000"
              />
              {getFieldError('serverUrl') && (
                <p id="serverUrl-error" className="mt-1 text-sm text-red-600" role="alert">
                  {getFieldError('serverUrl')}
                </p>
              )}
              <p className="mt-1 text-xs text-gray-400">
                格式示例: http://192.168.1.100:3000 或 https://api.example.com
              </p>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                连接状态
              </label>
              <div className={`flex items-center gap-2 p-3 rounded-lg ${
                connected && !settingsStatus.networkError
                  ? 'bg-green-50'
                  : 'bg-red-50'
              }`}>
                {connected && !settingsStatus.networkError ? (
                  <>
                    <Wifi className="w-5 h-5 text-green-600" />
                    <span className="text-sm text-green-700 font-medium">已连接</span>
                  </>
                ) : (
                  <>
                    <XCircle className="w-5 h-5 text-red-600" />
                    <span className="text-sm text-red-700 font-medium">未连接</span>
                  </>
                )}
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
              <ToggleSwitch
                checked={settings.behaviorPreferences.autoMode}
                onChange={(checked) => setBehaviorPreferences({ autoMode: checked })}
                label="自动模式开关"
                ariaLabel="切换自动模式"
              />
            </div>

            <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
              <div className="flex items-center gap-3">
                <Bell className="w-5 h-5 text-yellow-600" />
                <div>
                  <p className="font-medium text-gray-800 text-sm">通知提醒</p>
                  <p className="text-xs text-gray-500">接收系统状态变化和策略执行通知</p>
                </div>
              </div>
              <ToggleSwitch
                checked={settings.behaviorPreferences.notifications}
                onChange={(checked) => setBehaviorPreferences({ notifications: checked })}
                label="通知提醒开关"
                ariaLabel="切换通知提醒"
              />
            </div>

            <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
              <div className="flex items-center gap-3">
                <Cloud className="w-5 h-5 text-teal-600" />
                <div>
                  <p className="font-medium text-gray-800 text-sm">能耗优化</p>
                  <p className="text-xs text-gray-500">启用强化学习能耗优化算法</p>
                </div>
              </div>
              <ToggleSwitch
                checked={settings.behaviorPreferences.energyOptimization}
                onChange={(checked) => setBehaviorPreferences({ energyOptimization: checked })}
                label="能耗优化开关"
                ariaLabel="切换能耗优化"
              />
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
                <span className={`font-bold ${
                  getFieldError('targetTemp') ? 'text-red-600' : 'text-orange-600'
                }`}>
                  {settings.comfortParams.targetTemp}°C
                </span>
              </div>
              <RangeSlider
                value={settings.comfortParams.targetTemp}
                min={16}
                max={35}
                onChange={(value) => {
                  setComfortParams({ targetTemp: value });
                  setLocalErrors(prev => prev.filter(e => e.field !== 'targetTemp'));
                }}
                label="目标温度"
                ariaLabel="调整目标温度"
                unit="°C"
                accentColor="orange"
              />
              <div className="flex justify-between text-xs text-gray-400 mt-1">
                <span>16°C</span>
                <span>24°C</span>
                <span>35°C</span>
              </div>
              {getFieldError('targetTemp') && (
                <p className="mt-1 text-sm text-red-600">{getFieldError('targetTemp')}</p>
              )}
            </div>

            <div>
              <div className="flex justify-between text-sm mb-2">
                <label className="font-medium text-gray-700 flex items-center gap-2">
                  <Droplets className="w-4 h-4 text-blue-500" />
                  目标湿度
                </label>
                <span className={`font-bold ${
                  getFieldError('targetHumidity') ? 'text-red-600' : 'text-blue-600'
                }`}>
                  {settings.comfortParams.targetHumidity}%
                </span>
              </div>
              <RangeSlider
                value={settings.comfortParams.targetHumidity}
                min={10}
                max={95}
                onChange={(value) => {
                  setComfortParams({ targetHumidity: value });
                  setLocalErrors(prev => prev.filter(e => e.field !== 'targetHumidity'));
                }}
                label="目标湿度"
                ariaLabel="调整目标湿度"
                unit="%"
                accentColor="blue"
              />
              <div className="flex justify-between text-xs text-gray-400 mt-1">
                <span>10%</span>
                <span>50%</span>
                <span>95%</span>
              </div>
              {getFieldError('targetHumidity') && (
                <p className="mt-1 text-sm text-red-600">{getFieldError('targetHumidity')}</p>
              )}
            </div>

            <div>
              <div className="flex justify-between text-sm mb-2">
                <label className="font-medium text-gray-700 flex items-center gap-2">
                  <Sun className="w-4 h-4 text-yellow-500" />
                  目标光照
                </label>
                <span className={`font-bold ${
                  getFieldError('targetLight') ? 'text-red-600' : 'text-yellow-600'
                }`}>
                  {settings.comfortParams.targetLight} lux
                </span>
              </div>
              <RangeSlider
                value={settings.comfortParams.targetLight}
                min={50}
                max={5000}
                step={50}
                onChange={(value) => {
                  setComfortParams({ targetLight: value });
                  setLocalErrors(prev => prev.filter(e => e.field !== 'targetLight'));
                }}
                label="目标光照"
                ariaLabel="调整目标光照"
                unit="lux"
                accentColor="yellow"
              />
              <div className="flex justify-between text-xs text-gray-400 mt-1">
                <span>50 lux</span>
                <span>500 lux</span>
                <span>5000 lux</span>
              </div>
              {getFieldError('targetLight') && (
                <p className="mt-1 text-sm text-red-600">{getFieldError('targetLight')}</p>
              )}
            </div>

            <div>
              <div className="flex justify-between text-sm mb-2">
                <label className="font-medium text-gray-700 flex items-center gap-2">
                  <Wind className="w-4 h-4 text-teal-500" />
                  CO₂阈值
                </label>
                <span className={`font-bold ${
                  getFieldError('co2Threshold') ? 'text-red-600' : 'text-teal-600'
                }`}>
                  {settings.comfortParams.co2Threshold} ppm
                </span>
              </div>
              <RangeSlider
                value={settings.comfortParams.co2Threshold}
                min={400}
                max={5000}
                step={50}
                onChange={(value) => {
                  setComfortParams({ co2Threshold: value });
                  setLocalErrors(prev => prev.filter(e => e.field !== 'co2Threshold'));
                }}
                label="CO₂阈值"
                ariaLabel="调整CO₂阈值"
                unit="ppm"
                accentColor="teal"
              />
              <div className="flex justify-between text-xs text-gray-400 mt-1">
                <span>400 ppm</span>
                <span>1000 ppm</span>
                <span>5000 ppm</span>
              </div>
              {getFieldError('co2Threshold') && (
                <p className="mt-1 text-sm text-red-600">{getFieldError('co2Threshold')}</p>
              )}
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
                <span className={`font-bold ${
                  getFieldError('learningRate') ? 'text-red-600' : 'text-primary-600'
                }`}>
                  {settings.reinforcementLearning.learningRate}
                </span>
              </div>
              <RangeSlider
                value={settings.reinforcementLearning.learningRate}
                min={0.001}
                max={1}
                step={0.01}
                onChange={(value) => {
                  setReinforcementLearningParams({ learningRate: value });
                  setLocalErrors(prev => prev.filter(e => e.field !== 'learningRate'));
                }}
                label="学习速率"
                ariaLabel="调整学习速率"
                unit=""
                accentColor="primary"
              />
              <p className="text-xs text-gray-400 mt-2">
                控制每次学习时更新的幅度。较低的值使学习更稳定，较高的值加速学习。
              </p>
              {getFieldError('learningRate') && (
                <p className="mt-1 text-sm text-red-600">{getFieldError('learningRate')}</p>
              )}
            </div>

            <div>
              <div className="flex justify-between text-sm mb-2">
                <label className="font-medium text-gray-700">探索率 (ε)</label>
                <span className={`font-bold ${
                  getFieldError('explorationRate') ? 'text-red-600' : 'text-primary-600'
                }`}>
                  {settings.reinforcementLearning.explorationRate}
                </span>
              </div>
              <RangeSlider
                value={settings.reinforcementLearning.explorationRate}
                min={0}
                max={0.5}
                step={0.01}
                onChange={(value) => {
                  setReinforcementLearningParams({ explorationRate: value });
                  setLocalErrors(prev => prev.filter(e => e.field !== 'explorationRate'));
                }}
                label="探索率"
                ariaLabel="调整探索率"
                unit=""
                accentColor="primary"
              />
              <p className="text-xs text-gray-400 mt-2">
                控制随机探索新策略的概率。较高的值增加发现更好策略的机会，但可能导致更多能量消耗。
              </p>
              {getFieldError('explorationRate') && (
                <p className="mt-1 text-sm text-red-600">{getFieldError('explorationRate')}</p>
              )}
            </div>

            <div>
              <div className="flex justify-between text-sm mb-2">
                <label className="font-medium text-gray-700">折扣因子 (γ)</label>
                <span className={`font-bold ${
                  getFieldError('discountFactor') ? 'text-red-600' : 'text-primary-600'
                }`}>
                  {settings.reinforcementLearning.discountFactor}
                </span>
              </div>
              <RangeSlider
                value={settings.reinforcementLearning.discountFactor}
                min={0.1}
                max={0.999}
                step={0.01}
                onChange={(value) => {
                  setReinforcementLearningParams({ discountFactor: value });
                  setLocalErrors(prev => prev.filter(e => e.field !== 'discountFactor'));
                }}
                label="折扣因子"
                ariaLabel="调整折扣因子"
                unit=""
                accentColor="primary"
              />
              <p className="text-xs text-gray-400 mt-2">
                控制未来奖励的重要性。较高的值使算法更关注长期收益。
              </p>
              {getFieldError('discountFactor') && (
                <p className="mt-1 text-sm text-red-600">{getFieldError('discountFactor')}</p>
              )}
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

            <div className="flex items-center gap-3 pt-2">
              <button
                onClick={handleReset}
                disabled={settingsStatus.saving}
                aria-disabled={settingsStatus.saving}
                className="btn btn-secondary flex-1"
              >
                <Trash2 className="w-4 h-4 mr-2" />
                重置为默认值
              </button>
              <button
                onClick={handleSave}
                disabled={settingsStatus.saving}
                aria-disabled={settingsStatus.saving}
                className="btn btn-primary flex-1"
              >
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
