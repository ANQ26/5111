const express = require('express');
const router = express.Router();
const strategyController = require('../controllers/strategyController');

router.get('/', strategyController.getAllStrategies);
router.get('/:strategyId', strategyController.getStrategyById);
router.post('/generate', strategyController.generateStrategy);
router.post('/:strategyId/execute', strategyController.executeStrategy);
router.get('/history/zone/:zone', strategyController.getZoneHistory);

module.exports = router;
