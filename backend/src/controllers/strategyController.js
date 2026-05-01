const ControlStrategy = require('../models/ControlStrategy');
const strategyEngine = require('../services/strategyEngine');
const reinforcementLearning = require('../services/reinforcementLearning');

exports.getAllStrategies = async (req, res) => {
  try {
    const { status, zone, limit = 50 } = req.query;
    const query = {};
    
    if (status) query.status = status;
    if (zone) query.targetZone = zone;

    const strategies = await ControlStrategy.find(query)
      .sort({ timestamp: -1 })
      .limit(parseInt(limit));

    res.json({
      success: true,
      count: strategies.length,
      data: strategies
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
};

exports.getStrategyById = async (req, res) => {
  try {
    const { strategyId } = req.params;
    const strategy = await ControlStrategy.findOne({ strategyId });

    if (!strategy) {
      return res.status(404).json({
        success: false,
        error: 'Strategy not found'
      });
    }

    res.json({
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

exports.generateStrategy = async (req, res) => {
  return strategyEngine.generateStrategy(req, res);
};

exports.executeStrategy = async (req, res) => {
  try {
    const { strategyId } = req.params;

    const strategy = await ControlStrategy.findOne({ strategyId });

    if (!strategy) {
      return res.status(404).json({
        success: false,
        error: 'Strategy not found'
      });
    }

    if (strategy.status === 'completed') {
      return res.status(400).json({
        success: false,
        error: 'Strategy already executed'
      });
    }

    strategy.status = 'executing';
    await strategy.save();

    console.log(`Executing strategy: ${strategyId}`);
    console.log('Device actions:', strategy.deviceActions);

    strategy.status = 'completed';
    strategy.executionResult = {
      executedAt: new Date(),
      actualSaving: strategy.objectives?.predictedSaving || 0,
      comfortImprovement: 5
    };
    await strategy.save();

    await reinforcementLearning.learnFromExperience(strategy, strategy.executionResult);

    res.json({
      success: true,
      message: 'Strategy executed successfully',
      data: strategy
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
};

exports.getZoneHistory = async (req, res) => {
  try {
    const { zone } = req.params;
    const { limit = 20, days = 7 } = req.query;

    const startTime = new Date(Date.now() - parseInt(days) * 24 * 60 * 60 * 1000);

    const strategies = await ControlStrategy.find({
      targetZone: zone,
      timestamp: { $gte: startTime }
    }).sort({ timestamp: -1 }).limit(parseInt(limit));

    const stats = {
      total: strategies.length,
      completed: strategies.filter(s => s.status === 'completed').length,
      avgComfortScore: 0,
      avgEnergyEfficiency: 0,
      totalSavings: 0
    };

    const completedStrategies = strategies.filter(s => s.status === 'completed');
    if (completedStrategies.length > 0) {
      stats.avgComfortScore = completedStrategies.reduce((sum, s) => sum + (s.objectives?.comfortScore || 0), 0) / completedStrategies.length;
      stats.avgEnergyEfficiency = completedStrategies.reduce((sum, s) => sum + (s.objectives?.energyEfficiency || 0), 0) / completedStrategies.length;
      stats.totalSavings = completedStrategies.reduce((sum, s) => sum + (s.executionResult?.actualSaving || 0), 0);
    }

    res.json({
      success: true,
      zone,
      stats,
      data: strategies
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
};
