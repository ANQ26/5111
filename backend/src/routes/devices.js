const express = require('express');
const router = express.Router();
const deviceController = require('../controllers/deviceController');

router.get('/', deviceController.getAllDevices);
router.get('/:deviceId', deviceController.getDeviceById);
router.post('/register', deviceController.registerDevice);
router.put('/:deviceId/state', deviceController.updateDeviceState);
router.put('/:deviceId/mode', deviceController.setDeviceMode);
router.post('/:deviceId/control', deviceController.controlDevice);

module.exports = router;
