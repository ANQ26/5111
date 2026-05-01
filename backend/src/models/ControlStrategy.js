const mongoose = require('mongoose');

const controlStrategySchema = new mongoose.Schema({
  strategyId: {
    type: String,
    required: true,
    unique: true
  },
  timestamp: {
    type: Date,
    default: Date.now
  },
  generatedBy: {
    type: String,
    enum: ['rule-based', 'ai-prediction', 'reinforcement-learning'],
    default: 'rule-based'
  },
  targetZone: {
    type: String,
    required: true
  },
  environmentContext: {
    currentTemp: Number,
    currentHumidity: Number,
    currentLight: Number,
    airQuality: {
      pm25: Number,
      co2: Number
    }
  },
  weatherForecast: {
    forecastTemp: Number,
    forecastHumidity: Number,
    forecastCondition: String,
    forecastTime: Date
  },
  deviceActions: [{
    deviceId: String,
    deviceType: String,
    action: String,
    parameters: mongoose.Schema.Types.Mixed,
    priority: {
      type: Number,
      default: 1
    }
  }],
  objectives: {
    comfortScore: {
      type: Number,
      min: 0,
      max: 100
    },
    energyEfficiency: {
      type: Number,
      min: 0,
      max: 100
    },
    predictedSaving: Number
  },
  status: {
    type: String,
    enum: ['pending', 'executing', 'completed', 'failed', 'canceled'],
    default: 'pending'
  },
  executionResult: {
    executedAt: Date,
    actualSaving: Number,
    comfortImprovement: Number
  }
}, {
  timestamps: true
});

controlStrategySchema.index({ timestamp: -1, targetZone: 1 });

module.exports = mongoose.model('ControlStrategy', controlStrategySchema);
