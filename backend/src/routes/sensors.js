const express = require('express');
const router = express.Router();
const sensorController = require('../controllers/sensorController');

router.post('/data', sensorController.receiveSensorData);
router.get('/data/:deviceId', sensorController.getSensorDataByDevice);
router.get('/latest/:deviceId', sensorController.getLatestData);
router.get('/analytics/trends', sensorController.getTrends);

module.exports = router;
