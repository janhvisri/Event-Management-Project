// src/controllers/alertController.js
const Alert = require('../models/Alert');
const Session = require('../models/Session');

// GET /api/alerts – list capacity alerts (organizer only)
exports.listAlerts = async (req, res, next) => {
  try {
    const alerts = await Alert.find({ dismissedAt: null })
      .populate('session', 'title capacity')
      .sort({ createdAt: -1 });
    res.json(alerts);
  } catch (err) {
    next(err);
  }
};

// PATCH /api/alerts/:id/dismiss – dismiss an alert (organizer only)
exports.dismissAlert = async (req, res, next) => {
  try {
    const { id } = req.params;
    const alert = await Alert.findById(id);
    if (!alert) return res.status(404).json({ message: 'Alert not found' });
    alert.dismissedBy = req.user._id;
    alert.dismissedAt = new Date();
    await alert.save();
    res.json(alert);
  } catch (err) {
    next(err);
  }
};
