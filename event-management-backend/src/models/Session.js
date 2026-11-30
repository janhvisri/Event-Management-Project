const mongoose = require('mongoose');

const sessionSchema = new mongoose.Schema({
  event: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Event',
    required: true,
  },
  title: {
    type: String,
    required: true,
  },
  startTime: {
    type: Date,
    required: true,
  },
  durationMinutes: {
    type: Number,
    required: true,
  },
  location: {
    type: String,
  },
  capacity: {
    type: Number,
    required: true,
    min: 1,
  },
  activeSeats: {
    type: Number,
    default: 0,
    min: 0,
  },
  archived: {
    type: Boolean,
    default: false,
  },
}, { timestamps: true });

// Atomically reserve one seat if capacity is available
sessionSchema.statics.reserveSeat = async function (sessionId) {
  return this.findOneAndUpdate(
    {
      _id: sessionId,
      archived: false,
      $expr: { $lt: ['$activeSeats', '$capacity'] },
    },
    { $inc: { activeSeats: 1 } },
    { new: true }
  );
};

// Release one reserved seat
sessionSchema.statics.releaseSeat = async function (sessionId) {
  return this.findOneAndUpdate(
    {
      _id: sessionId,
      activeSeats: { $gt: 0 },
    },
    { $inc: { activeSeats: -1 } },
    { new: true }
  );
};

module.exports = mongoose.model('Session', sessionSchema);
