const mongoose = require('mongoose');

const deviceSchema = new mongoose.Schema({
  deviceId: {
    type: String,
    required: true,
    unique: true,
    index: true
  },
  name: {
    type: String,
    required: true
  },
  type: {
    type: String,
    enum: ['sensor', 'ac', 'ventilation', 'blind', 'heater'],
    required: true
  },
  location: {
    room: String,
    zone: String,
    x: Number,
    y: Number
  },
  status: {
    type: String,
    enum: ['online', 'offline', 'error'],
    default: 'offline'
  },
  currentState: {
    type: mongoose.Schema.Types.Mixed,
    default: {}
  },
  autoMode: {
    type: Boolean,
    default: true
  },
  energyConsumption: {
    type: Number,
    default: 0
  },
  lastUpdate: {
    type: Date,
    default: Date.now
  }
}, {
  timestamps: true
});

module.exports = mongoose.model('Device', deviceSchema);
