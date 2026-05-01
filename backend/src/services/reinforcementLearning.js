const ControlStrategy = require('../models/ControlStrategy');
const SensorData = require('../models/SensorData');

const LEARNING_RATE = 0.1;
const DISCOUNT_FACTOR = 0.9;
const EXPLORATION_RATE = 0.1;

const Q_TABLE = new Map();

const ACTIONS = [
  { deviceType: 'ac', action: 'cool', parameters: { targetTemp: 22, fanSpeed: 'low' }, energyCost: 3 },
  { deviceType: 'ac', action: 'cool', parameters: { targetTemp: 24, fanSpeed: 'auto' }, energyCost: 2 },
  { deviceType: 'ac', action: 'heat', parameters: { targetTemp: 24, fanSpeed: 'auto' }, energyCost: 2.5 },
  { deviceType: 'ac', action: 'heat', parameters: { targetTemp: 26, fanSpeed: 'low' }, energyCost: 3.5 },
  { deviceType: 'ventilation', action: 'low', parameters: { duration: 15 }, energyCost: 0.5 },
  { deviceType: 'ventilation', action: 'high', parameters: { duration: 30 }, energyCost: 1 },
  { deviceType: 'blind', action: 'close', parameters: { percentage: 50 }, energyCost: 0 },
  { deviceType: 'blind', action: 'open', parameters: { percentage: 100 }, energyCost: 0 },
  { deviceType: 'heater', action: 'on', parameters: { power: 50 }, energyCost: 2 },
  { deviceType: 'heater', action: 'on', parameters: { power: 80 }, energyCost: 3.5 },
  { deviceType: 'none', action: 'maintain', parameters: {}, energyCost: 0 }
];

const COMFORT_WEIGHTS = {
  temperature: 0.4,
  humidity: 0.2,
  airQuality: 0.2,
  light: 0.2
};

function getStateKey(context) {
  const { currentTemp, currentHumidity, currentLight, airQuality = {} } = context;
  
  const tempBin = Math.round((currentTemp || 24) / 2) * 2;
  const humidBin = Math.round((currentHumidity || 50) / 10) * 10;
  const lightBin = currentLight > 2000 ? 'high' : (currentLight > 500 ? 'medium' : 'low');
  const co2Bin = (airQuality.co2 || 600) > 1000 ? 'high' : 'normal';
  
  return `${tempBin}_${humidBin}_${lightBin}_${co2Bin}`;
}

function calculateReward(context, action, previousContext = null) {
  let comfortScore = calculateComfortScore(context);
  let energyPenalty = action.energyCost * 2;
  let improvementBonus = 0;
  
  if (previousContext) {
    const prevComfort = calculateComfortScore(previousContext);
    if (comfortScore > prevComfort) {
      improvementBonus = (comfortScore - prevComfort) * 0.5;
    }
  }
  
  const optimalAction = isOptimalAction(context, action);
  const optimalBonus = optimalAction ? 5 : 0;
  
  const totalReward = comfortScore - energyPenalty + improvementBonus + optimalBonus;
  
  return Math.max(-50, Math.min(100, totalReward));
}

function calculateComfortScore(context) {
  const { currentTemp, currentHumidity, currentLight, airQuality = {} } = context;
  
  let score = 50;
  
  if (currentTemp !== undefined) {
    const tempDiff = Math.abs(currentTemp - 24);
    const tempScore = Math.max(0, 100 - tempDiff * 15) * COMFORT_WEIGHTS.temperature;
    score += tempScore - 40;
  }
  
  if (currentHumidity !== undefined) {
    const humidDiff = Math.abs(currentHumidity - 50);
    const humidScore = Math.max(0, 100 - humidDiff * 3) * COMFORT_WEIGHTS.humidity;
    score += humidScore - 20;
  }
  
  if (airQuality.co2 !== undefined) {
    const co2Diff = Math.max(0, airQuality.co2 - 600);
    const co2Score = Math.max(0, 100 - co2Diff * 0.1) * COMFORT_WEIGHTS.airQuality;
    score += co2Score - 20;
  }
  
  if (currentLight !== undefined) {
    const lightOptimal = 500;
    const lightDiff = Math.abs(currentLight - lightOptimal);
    const lightScore = Math.max(0, 100 - lightDiff * 0.1) * COMFORT_WEIGHTS.light;
    score += lightScore - 20;
  }
  
  return Math.max(0, Math.min(100, score));
}

function isOptimalAction(context, action) {
  const { currentTemp, currentHumidity, currentLight, airQuality = {} } = context;
  
  if (currentTemp > 26 && action.action === 'cool') return true;
  if (currentTemp < 22 && (action.action === 'heat' || action.deviceType === 'heater')) return true;
  
  if (airQuality.co2 > 1000 && action.deviceType === 'ventilation') return true;
  
  if (currentLight > 1500 && action.action === 'close') return true;
  if (currentLight < 200 && action.action === 'open') return true;
  
  if (Math.abs((currentTemp || 24) - 24) <= 1 && 
      Math.abs((currentHumidity || 50) - 50) <= 10 &&
      action.action === 'maintain') return true;
  
  return false;
}

function updateQTable(stateKey, actionIndex, reward, nextStateKey) {
  if (!Q_TABLE.has(stateKey)) {
    Q_TABLE.set(stateKey, new Array(ACTIONS.length).fill(50));
  }
  
  if (!Q_TABLE.has(nextStateKey)) {
    Q_TABLE.set(nextStateKey, new Array(ACTIONS.length).fill(50));
  }
  
  const currentQ = Q_TABLE.get(stateKey)[actionIndex];
  const nextMaxQ = Math.max(...Q_TABLE.get(nextStateKey));
  
  const newQ = currentQ + LEARNING_RATE * (reward + DISCOUNT_FACTOR * nextMaxQ - currentQ);
  Q_TABLE.get(stateKey)[actionIndex] = newQ;
}

function selectBestAction(stateKey, context) {
  if (!Q_TABLE.has(stateKey)) {
    Q_TABLE.set(stateKey, new Array(ACTIONS.length).fill(50));
  }
  
  if (Math.random() < EXPLORATION_RATE) {
    return {
      actionIndex: Math.floor(Math.random() * ACTIONS.length),
      isExplore: true
    };
  }
  
  const qValues = Q_TABLE.get(stateKey);
  const relevantActions = getRelevantActions(context);
  
  let bestIndex = 0;
  let bestValue = -Infinity;
  
  for (const idx of relevantActions) {
    if (qValues[idx] > bestValue) {
      bestValue = qValues[idx];
      bestIndex = idx;
    }
  }
  
  return {
    actionIndex: bestIndex,
    isExplore: false
  };
}

function getRelevantActions(context) {
  const { currentTemp, currentHumidity, currentLight, airQuality = {} } = context;
  const relevant = [];
  
  if (currentTemp > 26) {
    relevant.push(0, 1);
  }
  if (currentTemp < 22) {
    relevant.push(2, 3, 8, 9);
  }
  if (airQuality.co2 > 600) {
    relevant.push(4, 5);
  }
  if (currentLight > 1000) {
    relevant.push(6);
  }
  if (currentLight < 300) {
    relevant.push(7);
  }
  
  relevant.push(10);
  
  return [...new Set(relevant)];
}

exports.getRecommendation = async (zone, context) => {
  try {
    const stateKey = getStateKey(context);
    
    const { actionIndex, isExplore } = selectBestAction(stateKey, context);
    const selectedAction = ACTIONS[actionIndex];
    
    return {
      actions: [
        {
          deviceType: selectedAction.deviceType,
          action: selectedAction.action,
          parameters: selectedAction.parameters,
          priority: isExplore ? 1 : 2,
          qValue: Q_TABLE.has(stateKey) ? Q_TABLE.get(stateKey)[actionIndex] : 50
        }
      ],
      confidence: isExplore ? 0.5 : 0.9,
      source: 'reinforcement-learning'
    };

  } catch (error) {
    console.error('Error in reinforcement learning recommendation:', error);
    return null;
  }
};

exports.learnFromExperience = async (strategy, result) => {
  try {
    const { environmentContext, deviceActions, objectives } = strategy;
    const { actualSaving, comfortImprovement, executedAt } = result || {};
    
    const stateKey = getStateKey(environmentContext);
    
    for (const deviceAction of deviceActions) {
      const actionIndex = ACTIONS.findIndex(a => 
        a.deviceType === deviceAction.deviceType && 
        a.action === deviceAction.action
      );
      
      if (actionIndex >= 0) {
        const action = ACTIONS[actionIndex];
        
        let reward = 0;
        if (objectives) {
          reward = objectives.comfortScore * 0.6 + objectives.energyEfficiency * 0.4;
        }
        
        if (actualSaving) {
          reward += actualSaving * 0.5;
        }
        
        if (comfortImprovement) {
          reward += comfortImprovement * 0.3;
        }
        
        const futureContext = {
          currentTemp: (environmentContext.currentTemp || 24) + (comfortImprovement ? Math.sign(comfortImprovement) * 0.5 : 0),
          currentHumidity: environmentContext.currentHumidity || 50,
          currentLight: environmentContext.currentLight || 500,
          airQuality: environmentContext.airQuality || {}
        };
        
        const nextStateKey = getStateKey(futureContext);
        
        updateQTable(stateKey, actionIndex, reward, nextStateKey);
        
        console.log(`RL Learning: state=${stateKey}, action=${actionIndex}, reward=${reward}`);
      }
    }

  } catch (error) {
    console.error('Error in reinforcement learning:', error);
  }
};

exports.getQTableSummary = () => {
  const summary = {
    totalStates: Q_TABLE.size,
    sampleStates: []
  };
  
  let count = 0;
  for (const [state, values] of Q_TABLE.entries()) {
    if (count < 5) {
      const maxQ = Math.max(...values);
      const minQ = Math.min(...values);
      const avgQ = values.reduce((a, b) => a + b, 0) / values.length;
      
      summary.sampleStates.push({
        state,
        maxQ,
        minQ,
        avgQ
      });
      count++;
    }
  }
  
  return summary;
};

exports.initializeFromHistory = async () => {
  try {
    const strategies = await ControlStrategy.find({
      status: 'completed',
      executionResult: { $exists: true }
    }).limit(100);
    
    for (const strategy of strategies) {
      if (strategy.executionResult) {
        await exports.learnFromExperience(strategy, strategy.executionResult);
      }
    }
    
    console.log(`RL initialized from ${strategies.length} historical strategies`);
    return strategies.length;

  } catch (error) {
    console.error('Error initializing RL from history:', error);
    return 0;
  }
};
