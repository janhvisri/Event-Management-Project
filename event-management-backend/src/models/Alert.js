const mongoose = require('mongoose');

const alertSchema = new mongoose.Schema({
  session: { type: mongoose.Schema.Types.ObjectId, ref: 'Session', required: true },
  type: { type: String, enum: ['capacity'], default: 'capacity' },
  dismissedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  dismissedAt: { type: Date },
}, { timestamps: true });

module.exports = mongoose.model('Alert', alertSchema);
