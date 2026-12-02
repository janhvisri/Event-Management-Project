const mongoose = require('mongoose');

const alertSchema = new mongoose.Schema(
  {
    session: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Session',
      required: true,
      index: true,
    },
    type: { type: String, enum: ['capacity'], default: 'capacity' },
    // Remains true while the session stays at capacity; set false once a seat frees up
    activeCycle: { type: Boolean, default: true, index: true },
    dismissedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    dismissedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Alert', alertSchema);
