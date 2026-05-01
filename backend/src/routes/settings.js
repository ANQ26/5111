const express = require('express');
const router = express.Router();
const settingsController = require('../controllers/settingsController');

router.get('/', settingsController.getSettings);
router.put('/', settingsController.updateSettings);
router.post('/reset', settingsController.resetSettings);
router.post('/sync', settingsController.syncSettings);
router.get('/validation-rules', settingsController.getValidationRules);

module.exports = router;
