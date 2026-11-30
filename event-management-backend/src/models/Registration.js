const mongoose = require('mongoose');

const registrationSchema = new mongoose.Schema({
  session: { type: mongoose.Schema.Types.ObjectId, ref: 'Session', required: true },
  attendeeName: { type: String, required: true },
  attendeeEmail: { type: String, required: true },
  status: {
    type: String,
    enum: ['reserved', 'confirmed', 'checkedin', 'expired', 'cancelled'],
    default: 'reserved'
  },
  reservedAt: { type: Date, default: Date.now },
  confirmedAt: { type: Date },
  checkedInAt: { type: Date },
  expiredAt: { type: Date },
  cancelledAt: { type: Date },
  // Immutable history of status changes
  history: [{
    changedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    fromStatus: String,
    toStatus: String,
    at: { type: Date, default: Date.now }
  }]
}, { timestamps: true });

module.exports = mongoose.model('Registration', registrationSchema);
