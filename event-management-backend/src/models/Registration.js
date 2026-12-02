const mongoose = require('mongoose');

const historyEntrySchema = new mongoose.Schema(
  {
    changedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    fromStatus: { type: String, default: null },
    toStatus: { type: String, required: true },
    note: { type: String, trim: true },
    at: { type: Date, default: Date.now },
  },
  { _id: false }
);

const registrationSchema = new mongoose.Schema(
  {
    session: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Session',
      required: true,
      index: true,
    },
    attendeeName: { type: String, required: true, trim: true },
    attendeeEmail: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      index: true,
    },
    status: {
      type: String,
      enum: ['reserved', 'confirmed', 'checkedin', 'expired', 'cancelled'],
      default: 'reserved',
      index: true,
    },
    reservedAt: { type: Date, default: Date.now, index: true },
    confirmedAt: { type: Date },
    checkedInAt: { type: Date, index: true },
    expiredAt: { type: Date },
    cancelledAt: { type: Date },
    // Append-only immutable history of creation, status transitions, and staff notes
    history: [historyEntrySchema],
  },
  { timestamps: true }
);

registrationSchema.index({ session: 1, status: 1 });
registrationSchema.index({ session: 1, attendeeEmail: 1 });

module.exports = mongoose.model('Registration', registrationSchema);
