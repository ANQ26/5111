const ControlStrategy = require('../models/ControlStrategy');
const Device = require('../models/Device');
const weatherService = require('./weatherService');
const reinforcementLearning = require('./reinforcementLearning');

const STRATEGY_THRESHOLD = {
  tempChange: 2,
  humidityChange: 10,
  co2Change: 200
};

const lastEvaluations = new Map();

exports.evaluateForStrategy = async (sensorData) => {
  try {
    const { deviceId, temperature, humidity, airQuality = {} } = sensorData;
    const now = Date.now();
    const lastEval = lastEvaluations.get(deviceId);

    if (lastEval && now - lastEval.timestamp < 5 * 60 * 1000) {
      const tempDiff = Math.abs(temperature - lastEval.temperature);
      const humidDiff = Math.abs(humidity - lastEval.humidity);
      const co2Diff = airQuality.co2 ? Math.abs(airQuality.co2 - (lastEval.co2 || 0)) : 0;

      if (tempDiff < STRATEGY_THRESHOLD.tempChange &&
          humidDiff < STRATEGY_THRESHOLD.humidityChange &&
          co2Diff < STRATEGY_THRESHOLD.co2Change) {
        return null;
      }
    }

    lastEvaluations.set(deviceId, {
      timestamp: now,
      temperature,
      humidity,
      co2: airQuality.co2
    });

    const devices = await Device.find({
      'location.zone': { $exists: true },
      autoMode: true
    });

    const zones = [...new Set(devices.map(d => d.location?.zone).filter(Boolean))];

    for (const zone of zones) {
      await generateZoneStrategy(zone, sensorData);
    }

  } catch (error) {
    console.error('Error evaluating strategy:', error);
  }
};

async function generateZoneStrategy(zone, sensorData) {
  const { temperature, humidity, lightLevel, airQuality = {} } = sensorData;

  const weatherForecast = await weatherService.getForecast().catch(() => null);

  const context = {
    currentTemp: temperature,
    currentHumidity: humidity,
    currentLight: lightLevel,
    airQuality: {
      pm25: airQuality.pm25,
      co2: airQuality.co2
    }
  };

  const rlRecommendation = await reinforcementLearning.getRecommendation(zone, context);

  const deviceActions = await generateDeviceActions(zone, context, weatherForecast, rlRecommendation);

  if (deviceActions.length === 0) {
    return null;
  }

  const objectives = calculateObjectives(context, weatherForecast, deviceActions);

  const strategy = new ControlStrategy({
    strategyId: `STRAT_${Date.now()}_${zone}`,
    targetZone: zone,
    generatedBy: rlRecommendation ? 'reinforcement-learning' : 'ai-prediction',
    environmentContext: context,
    weatherForecast: weatherForecast ? {
      forecastTemp: weatherForecast.temperature,
      forecastHumidity: weatherForecast.humidity,
      forecastCondition: weatherForecast.condition,
      forecastTime: new Date(Date.now() + 3600000)
    } : undefined,
    deviceActions,
    objectives
  });

  await strategy.save();

  return strategy;
}

async function generateDeviceActions(zone, context, weatherForecast, rlRecommendation) {
  const actions = [];
  const devices = await Device.find({ 'location.zone': zone, autoMode: true });

  const { currentTemp, currentHumidity, currentLight, airQuality } = context;

  const optimalTemp = 24;
  const optimalHumidity = 50;
  const optimalLight = 500;

  if (rlRecommendation && rlRecommendation.actions) {
    for (const recAction of rlRecommendation.actions) {
      const device = devices.find(d => d.type === recAction.deviceType);
      if (device) {
        actions.push({
          deviceId: device.deviceId,
          deviceType: device.type,
          action: recAction.action,
          parameters: recAction.parameters,
          priority: recAction.priority || 1
        });
      }
    }
    return actions;
  }

  for (const device of devices) {
    switch (device.type) {
      case 'ac':
        if (currentTemp > optimalTemp + 1) {
          actions.push({
            deviceId: device.deviceId,
            deviceType: 'ac',
            action: 'cool',
            parameters: { targetTemp: optimalTemp, fanSpeed: 'auto' },
            priority: 2
          });
        } else if (currentTemp < optimalTemp - 1) {
          actions.push({
            deviceId: device.deviceId,
            deviceType: 'ac',
            action: 'heat',
            parameters: { targetTemp: optimalTemp, fanSpeed: 'auto' },
            priority: 2
          });
        }
        break;

      case 'ventilation':
        if (airQuality?.co2 > 1000) {
          actions.push({
            deviceId: device.deviceId,
            deviceType: 'ventilation',
            action: 'high',
            parameters: { duration: 30 },
            priority: 3
          });
        } else if (airQuality?.co2 > 600) {
          actions.push({
            deviceId: device.deviceId,
            deviceType: 'ventilation',
            action: 'low',
            parameters: { duration: 15 },
            priority: 1
          });
        }
        break;

      case 'blind':
        if (currentLight > optimalLight * 1.5) {
          actions.push({
            deviceId: device.deviceId,
            deviceType: 'blind',
            action: 'close',
            parameters: { percentage: 50 },
            priority: 1
          });
        } else if (currentLight < optimalLight * 0.5) {
          actions.push({
            deviceId: device.deviceId,
            deviceType: 'blind',
            action: 'open',
            parameters: { percentage: 100 },
            priority: 1
          });
        }
        break;

      case 'heater':
        if (currentTemp < optimalTemp - 2) {
          actions.push({
            deviceId: device.deviceId,
            deviceType: 'heater',
            action: 'on',
            parameters: { power: 70 },
            priority: 2
          });
        }
        break;
    }
  }

  if (weatherForecast) {
    const futureTempDiff = weatherForecast.temperature - currentTemp;
    
    if (futureTempDiff > 3) {
      const acDevice = devices.find(d => d.type === 'ac');
      if (acDevice && !actions.find(a => a.deviceId === acDevice.deviceId)) {
        actions.push({
          deviceId: acDevice.deviceId,
          deviceType: 'ac',
          action: 'pre_cool',
          parameters: { targetTemp: optimalTemp, delay: 30 },
          priority: 1
        });
      }
    } else if (futureTempDiff < -3) {
      const heaterDevice = devices.find(d => d.type === 'heater' || d.type === 'ac');
      if (heaterDevice && !actions.find(a => a.deviceId === heaterDevice.deviceId)) {
        actions.push({
          deviceId: heaterDevice.deviceId,
          deviceType: heaterDevice.type,
          action: heaterDevice.type === 'ac' ? 'pre_heat' : 'pre_heat',
          parameters: { targetTemp: optimalTemp, delay: 30 },
          priority: 1
        });
      }
    }
  }

  return actions.sort((a, b) => b.priority - a.priority);
}

function calculateObjectives(context, weatherForecast, actions) {
  let comfortScore = 50;
  let energyEfficiency = 50;
  let predictedSaving = 0;

  const tempDiff = Math.abs((context.currentTemp || 24) - 24);
  const humidDiff = Math.abs((context.currentHumidity || 50) - 50);
  const co2Level = context.airQuality?.co2 || 600;

  if (tempDiff < 1) comfortScore += 20;
  else if (tempDiff < 3) comfortScore += 10;
  else comfortScore -= 10;

  if (humidDiff < 10) comfortScore += 10;
  else if (humidDiff < 20) comfortScore += 5;
  else comfortScore -= 5;

  if (co2Level < 800) comfortScore += 10;
  else if (co2Level < 1200) comfortScore -= 5;
  else comfortScore -= 15;

  const acActions = actions.filter(a => a.deviceType === 'ac' || a.deviceType === 'heater');
  if (acActions.length === 0) {
    energyEfficiency += 30;
    predictedSaving += 15;
  } else {
    const isPreemptive = acActions.some(a => a.action.includes('pre_'));
    if (isPreemptive) {
      energyEfficiency += 15;
      predictedSaving += 20;
    }
  }

  const ventActions = actions.filter(a => a.deviceType === 'ventilation');
  if (ventActions.length > 0 && co2Level > 1000) {
    comfortScore += 15;
    energyEfficiency += 5;
  }

  const blindActions = actions.filter(a => a.deviceType === 'blind');
  if (blindActions.length > 0) {
    energyEfficiency += 10;
    predictedSaving += 5;
  }

  comfortScore = Math.max(0, Math.min(100, comfortScore));
  energyEfficiency = Math.max(0, Math.min(100, energyEfficiency));

  return {
    comfortScore,
    energyEfficiency,
    predictedSaving
  };
}

exports.generateStrategy = async (req, res) => {
  try {
    const { zone, context } = req.body;

    if (!zone) {
      return res.status(400).json({
        success: false,
        error: 'Zone is required'
      });
    }

    const strategy = await generateZoneStrategy(zone, context || {});

    if (!strategy) {
      return res.json({
        success: true,
        message: 'No action needed for current conditions',
        strategy: null
      });
    }

    res.status(201).json({
      success: true,
      data: strategy
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
};
