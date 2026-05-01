const mongoose = require('mongoose');

const comfortParamsSchema = new mongoose.Schema({
  targetTemp: {
    type: Number,
    min: 16,
    max: 35,
    default: 24
  },
  targetHumidity: {
    type: Number,
    min: 10,
    max: 95,
    default: 50
  },
  targetLight: {
    type: Number,
    min: 50,
    max: 5000,
    default: 500
  },
  co2Threshold: {
    type: Number,
    min: 400,
    max: 5000,
    default: 1000
  }
}, { _id: false });

const behaviorPreferencesSchema = new mongoose.Schema({
  autoMode: {
    type: Boolean,
    default: true
  },
  notifications: {
    type: Boolean,
    default: true
  },
  energyOptimization: {
    type: Boolean,
    default: true
  }
}, { _id: false });

const reinforcementLearningSchema = new mongoose.Schema({
  learningRate: {
    type: Number,
    min: 0.001,
    max: 1,
    default: 0.1
  },
  explorationRate: {
    type: Number,
    min: 0,
    max: 1,
    default: 0.1
  },
  discountFactor: {
    type: Number,
    min: 0.1,
    max: 0.999,
    default: 0.9
  }
}, { _id: false });

const serverConfigSchema = new mongoose.Schema({
  serverUrl: {
    type: String,
    default: 'http://localhost:3000'
  }
}, { _id: false });

const settingsSchema = new mongoose.Schema({
  profileId: {
    type: String,
    required: true,
    unique: true,
    default: 'default'
  },
  profileName: {
    type: String,
    default: '默认配置'
  },
  isActive: {
    type: Boolean,
    default: true
  },
  serverConfig: {
    type: serverConfigSchema,
    default: () => ({})
  },
  behaviorPreferences: {
    type: behaviorPreferencesSchema,
    default: () => ({})
  },
  comfortParams: {
    type: comfortParamsSchema,
    default: () => ({})
  },
  reinforcementLearning: {
    type: reinforcementLearningSchema,
    default: () => ({})
  },
  lastUpdatedBy: {
    type: String,
    default: 'system'
  },
  lastSyncedAt: {
    type: Date
  }
}, {
  timestamps: true
});

settingsSchema.statics.getDefaultSettings = async function() {
  let settings = await this.findOne({ profileId: 'default' });
  if (!settings) {
    settings = await this.create({ profileId: 'default', isActive: true });
  }
  return settings;
};

settingsSchema.statics.updateSettings = async function(profileId, updates) {
  const settings = await this.findOneAndUpdate(
    { profileId },
    { 
      $set: {
        ...updates,
        lastUpdatedBy: 'user',
        lastSyncedAt: new Date()
      }
    },
    { new: true, upsert: true, runValidators: true }
  );
  return settings;
};

settingsSchema.statics.resetToDefaults = async function(profileId) {
  const defaultSettings = {
    serverConfig: { serverUrl: 'http://localhost:3000' },
    behaviorPreferences: { autoMode: true, notifications: true, energyOptimization: true },
    comfortParams: { targetTemp: 24, targetHumidity: 50, targetLight: 500, co2Threshold: 1000 },
    reinforcementLearning: { learningRate: 0.1, explorationRate: 0.1, discountFactor: 0.9 }
  };
  
  const settings = await this.findOneAndUpdate(
    { profileId },
    { 
      $set: {
        ...defaultSettings,
        lastUpdatedBy: 'system',
        lastSyncedAt: new Date()
      }
    },
    { new: true }
  );
  return settings;
};

module.exports = mongoose.model('Settings', settingsSchema);
