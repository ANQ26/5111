const mongoose = require('mongoose');

const sensorDataSchema = new mongoose.Schema({
  deviceId: {
    type: String,
    required: true,
    index: true
  },
  timestamp: {
    type: Date,
    default: Date.now,
    index: true
  },
  temperature: {
    type: Number,
    required: true
  },
  humidity: {
    type: Number,
    required: true
  },
  lightLevel: {
    type: Number,
    required: true
  },
  airQuality: {
    pm25: Number,
    pm10: Number,
    co2: Number,
    tvoc: Number
  },
  rawData: {
    type: String
  },
  semanticTags: [{
    type: String
  }]
}, {
  timestamps: true
});

sensorDataSchema.index({ timestamp: -1, deviceId: 1 });

module.exports = mongoose.model('SensorData', sensorDataSchema);
