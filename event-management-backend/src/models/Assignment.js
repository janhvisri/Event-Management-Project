const mongoose = require('mongoose');

const assignmentSchema = new mongoose.Schema(
  {
    session: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Session',
      required: true,
      index: true,
    },
    staff: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
  },
  { timestamps: true }
);

assignmentSchema.index({ session: 1, staff: 1 }, { unique: true });

module.exports = mongoose.model('Assignment', assignmentSchema);
