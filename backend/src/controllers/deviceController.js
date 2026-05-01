const Device = require('../models/Device');

exports.getAllDevices = async (req, res) => {
  try {
    const { type, status, zone } = req.query;
    const query = {};
    
    if (type) query.type = type;
    if (status) query.status = status;
    if (zone) query['location.zone'] = zone;

    const devices = await Device.find(query).sort({ createdAt: -1 });
    
    res.json({
      success: true,
      count: devices.length,
      data: devices
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
};

exports.getDeviceById = async (req, res) => {
  try {
    const { deviceId } = req.params;
    const device = await Device.findOne({ deviceId });

    if (!device) {
      return res.status(404).json({
        success: false,
        error: 'Device not found'
      });
    }

    res.json({
      success: true,
      data: device
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
};

exports.registerDevice = async (req, res) => {
  try {
    const { deviceId, name, type, location } = req.body;

    const existingDevice = await Device.findOne({ deviceId });
    if (existingDevice) {
      return res.status(400).json({
        success: false,
        error: 'Device already registered'
      });
    }

    const device = new Device({
      deviceId,
      name,
      type,
      location,
      status: 'online'
    });

    await device.save();

    res.status(201).json({
      success: true,
      data: device
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
};

exports.updateDeviceState = async (req, res) => {
  try {
    const { deviceId } = req.params;
    const { currentState, status } = req.body;

    const device = await Device.findOne({ deviceId });
    
    if (!device) {
      return res.status(404).json({
        success: false,
        error: 'Device not found'
      });
    }

    if (currentState) {
      device.currentState = { ...device.currentState, ...currentState };
    }
    
    if (status) {
      device.status = status;
    }
    
    device.lastUpdate = new Date();
    await device.save();

    res.json({
      success: true,
      data: device
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
};

exports.setDeviceMode = async (req, res) => {
  try {
    const { deviceId } = req.params;
    const { autoMode } = req.body;

    const device = await Device.findOneAndUpdate(
      { deviceId },
      { autoMode, lastUpdate: new Date() },
      { new: true }
    );

    if (!device) {
      return res.status(404).json({
        success: false,
        error: 'Device not found'
      });
    }

    res.json({
      success: true,
      data: device
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
};

exports.controlDevice = async (req, res) => {
  try {
    const { deviceId } = req.params;
    const { action, parameters } = req.body;

    const device = await Device.findOne({ deviceId });

    if (!device) {
      return res.status(404).json({
        success: false,
        error: 'Device not found'
      });
    }

    if (!device.autoMode) {
      return res.status(400).json({
        success: false,
        error: 'Device is in manual mode, auto-control disabled'
      });
    }

    console.log(`Executing control action for ${deviceId}: ${action}`, parameters);

    res.json({
      success: true,
      message: `Action ${action} queued for device ${deviceId}`,
      action,
      parameters
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
};
