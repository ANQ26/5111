const SensorData = require('../models/SensorData');
const semanticAnalyzer = require('../services/semanticAnalyzer');
const strategyEngine = require('../services/strategyEngine');

exports.receiveSensorData = async (req, res) => {
  try {
    const { deviceId, temperature, humidity, lightLevel, airQuality, rawData } = req.body;
    
    const semanticTags = semanticAnalyzer.analyzeEnvironmentalData({
      temperature,
      humidity,
      lightLevel,
      airQuality
    });

    const sensorData = new SensorData({
      deviceId,
      temperature,
      humidity,
      lightLevel,
      airQuality,
      rawData: rawData || JSON.stringify(req.body),
      semanticTags
    });

    await sensorData.save();

    const io = req.app.get('io');
    if (io) {
      io.to(deviceId).emit('sensorUpdate', sensorData);
      io.emit('globalUpdate', {
        type: 'sensor',
        data: sensorData
      });
    }

    await strategyEngine.evaluateForStrategy(sensorData);

    res.status(201).json({
      success: true,
      data: sensorData,
      semanticTags
    });

  } catch (error) {
    console.error('Error receiving sensor data:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
};

exports.getSensorDataByDevice = async (req, res) => {
  try {
    const { deviceId } = req.params;
    const { limit = 100, startTime, endTime } = req.query;

    const query = { deviceId };
    
    if (startTime || endTime) {
      query.timestamp = {};
      if (startTime) query.timestamp.$gte = new Date(startTime);
      if (endTime) query.timestamp.$lte = new Date(endTime);
    }

    const data = await SensorData.find(query)
      .sort({ timestamp: -1 })
      .limit(parseInt(limit));

    res.json({
      success: true,
      count: data.length,
      data
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
};

exports.getLatestData = async (req, res) => {
  try {
    const { deviceId } = req.params;

    const data = await SensorData.findOne({ deviceId })
      .sort({ timestamp: -1 });

    if (!data) {
      return res.status(404).json({
        success: false,
        error: 'No data found for this device'
      });
    }

    res.json({
      success: true,
      data
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
};

exports.getTrends = async (req, res) => {
  try {
    const { deviceId, period = '24h' } = req.query;
    
    let timeRange = 24 * 60 * 60 * 1000;
    if (period === '7d') timeRange = 7 * 24 * 60 * 60 * 1000;
    if (period === '30d') timeRange = 30 * 24 * 60 * 60 * 1000;

    const startTime = new Date(Date.now() - timeRange);
    
    const query = { timestamp: { $gte: startTime } };
    if (deviceId) query.deviceId = deviceId;

    const trends = await SensorData.aggregate([
      { $match: query },
      {
        $group: {
          _id: {
            $dateToString: {
              format: period === '30d' ? '%Y-%m-%d' : (period === '7d' ? '%Y-%m-%dT%H' : '%Y-%m-%dT%H:%M'),
              date: '$timestamp'
            }
          },
          avgTemp: { $avg: '$temperature' },
          avgHumidity: { $avg: '$humidity' },
          avgLight: { $avg: '$lightLevel' },
          maxTemp: { $max: '$temperature' },
          minTemp: { $min: '$temperature' }
        }
      },
      { $sort: { _id: 1 } }
    ]);

    res.json({
      success: true,
      period,
      data: trends
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
};
