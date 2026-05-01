const Settings = require('../models/Settings');

const validateSettings = (data) => {
  const errors = [];
  
  if (data.serverConfig?.serverUrl) {
    const urlPattern = /^(https?:\/\/)[\w.-]+(?:\.[\w.-]+)+[\w\-._~:/?#[\]@!$&'()*+,;=.]+$/;
    if (!urlPattern.test(data.serverConfig.serverUrl)) {
      errors.push({ field: 'serverUrl', message: '服务端地址格式无效，请输入有效的URL' });
    }
  }
  
  if (data.comfortParams) {
    const { targetTemp, targetHumidity, targetLight, co2Threshold } = data.comfortParams;
    
    if (targetTemp !== undefined && (targetTemp < 16 || targetTemp > 35)) {
      errors.push({ field: 'targetTemp', message: '目标温度必须在 16°C - 35°C 之间' });
    }
    
    if (targetHumidity !== undefined && (targetHumidity < 10 || targetHumidity > 95)) {
      errors.push({ field: 'targetHumidity', message: '目标湿度必须在 10% - 95% 之间' });
    }
    
    if (targetLight !== undefined && (targetLight < 50 || targetLight > 5000)) {
      errors.push({ field: 'targetLight', message: '目标光照必须在 50 - 5000 lux 之间' });
    }
    
    if (co2Threshold !== undefined && (co2Threshold < 400 || co2Threshold > 5000)) {
      errors.push({ field: 'co2Threshold', message: 'CO₂阈值必须在 400 - 5000 ppm 之间' });
    }
  }
  
  if (data.reinforcementLearning) {
    const { learningRate, explorationRate, discountFactor } = data.reinforcementLearning;
    
    if (learningRate !== undefined && (learningRate < 0.001 || learningRate > 1)) {
      errors.push({ field: 'learningRate', message: '学习速率必须在 0.001 - 1 之间' });
    }
    
    if (explorationRate !== undefined && (explorationRate < 0 || explorationRate > 1)) {
      errors.push({ field: 'explorationRate', message: '探索率必须在 0 - 1 之间' });
    }
    
    if (discountFactor !== undefined && (discountFactor < 0.1 || discountFactor > 0.999)) {
      errors.push({ field: 'discountFactor', message: '折扣因子必须在 0.1 - 0.999 之间' });
    }
  }
  
  return errors;
};

exports.getSettings = async (req, res) => {
  try {
    const { profileId = 'default' } = req.query;
    const settings = await Settings.getDefaultSettings();

    res.json({
      success: true,
      data: {
        profileId: settings.profileId,
        profileName: settings.profileName,
        serverConfig: settings.serverConfig,
        behaviorPreferences: settings.behaviorPreferences,
        comfortParams: settings.comfortParams,
        reinforcementLearning: settings.reinforcementLearning,
        lastSyncedAt: settings.lastSyncedAt,
        updatedAt: settings.updatedAt
      }
    });

  } catch (error) {
    console.error('Failed to get settings:', error);
    res.status(500).json({
      success: false,
      error: '获取设置失败',
      details: error.message
    });
  }
};

exports.updateSettings = async (req, res) => {
  try {
    const { profileId = 'default', ...updates } = req.body;

    const errors = validateSettings(updates);
    if (errors.length > 0) {
      return res.status(400).json({
        success: false,
        error: '数据验证失败',
        validationErrors: errors
      });
    }

    const settings = await Settings.updateSettings(profileId, updates);

    const io = req.app.get('io');
    if (io) {
      io.emit('settingsUpdated', {
        profileId,
        changes: Object.keys(updates),
        timestamp: new Date().toISOString()
      });
    }

    res.json({
      success: true,
      message: '设置已更新',
      data: {
        profileId: settings.profileId,
        profileName: settings.profileName,
        serverConfig: settings.serverConfig,
        behaviorPreferences: settings.behaviorPreferences,
        comfortParams: settings.comfortParams,
        reinforcementLearning: settings.reinforcementLearning,
        lastSyncedAt: settings.lastSyncedAt
      }
    });

  } catch (error) {
    console.error('Failed to update settings:', error);
    
    if (error.name === 'ValidationError') {
      const validationErrors = Object.values(error.errors).map(err => ({
        field: err.path,
        message: err.message
      }));
      return res.status(400).json({
        success: false,
        error: '数据验证失败',
        validationErrors
      });
    }

    res.status(500).json({
      success: false,
      error: '更新设置失败',
      details: error.message
    });
  }
};

exports.resetSettings = async (req, res) => {
  try {
    const { profileId = 'default' } = req.body;

    const settings = await Settings.resetToDefaults(profileId);

    const io = req.app.get('io');
    if (io) {
      io.emit('settingsReset', {
        profileId,
        timestamp: new Date().toISOString()
      });
    }

    res.json({
      success: true,
      message: '设置已重置为默认值',
      data: {
        profileId: settings.profileId,
        profileName: settings.profileName,
        serverConfig: settings.serverConfig,
        behaviorPreferences: settings.behaviorPreferences,
        comfortParams: settings.comfortParams,
        reinforcementLearning: settings.reinforcementLearning,
        lastSyncedAt: settings.lastSyncedAt
      }
    });

  } catch (error) {
    console.error('Failed to reset settings:', error);
    res.status(500).json({
      success: false,
      error: '重置设置失败',
      details: error.message
    });
  }
};

exports.syncSettings = async (req, res) => {
  try {
    const { profileId = 'default', syncSource = 'frontend' } = req.body;

    const settings = await Settings.findOneAndUpdate(
      { profileId },
      { 
        $set: {
          lastSyncedAt: new Date(),
          lastUpdatedBy: syncSource
        }
      },
      { new: true }
    );

    if (!settings) {
      return res.status(404).json({
        success: false,
        error: '配置文件未找到'
      });
    }

    res.json({
      success: true,
      message: '设置同步成功',
      data: {
        lastSyncedAt: settings.lastSyncedAt,
        profileId: settings.profileId
      }
    });

  } catch (error) {
    console.error('Failed to sync settings:', error);
    res.status(500).json({
      success: false,
      error: '同步设置失败',
      details: error.message
    });
  }
};

exports.getValidationRules = async (req, res) => {
  try {
    const rules = {
      serverConfig: {
        serverUrl: {
          type: 'string',
          pattern: 'https?:\\/\\/[\\w.-]+(?:\\.[\\w.-]+)+[\\w\\-._~:\\/?#[\\]@!$&\'()*+,;=.]+',
          example: 'http://localhost:3000'
        }
      },
      comfortParams: {
        targetTemp: { min: 16, max: 35, default: 24, unit: '°C' },
        targetHumidity: { min: 10, max: 95, default: 50, unit: '%' },
        targetLight: { min: 50, max: 5000, default: 500, unit: 'lux' },
        co2Threshold: { min: 400, max: 5000, default: 1000, unit: 'ppm' }
      },
      reinforcementLearning: {
        learningRate: { min: 0.001, max: 1, default: 0.1, step: 0.01 },
        explorationRate: { min: 0, max: 1, default: 0.1, step: 0.01 },
        discountFactor: { min: 0.1, max: 0.999, default: 0.9, step: 0.01 }
      }
    };

    res.json({
      success: true,
      data: rules
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      error: '获取验证规则失败',
      details: error.message
    });
  }
};
