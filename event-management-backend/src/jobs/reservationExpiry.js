const cron = require('node-cron');
const Registration = require('../models/Registration');
const Session = require('../models/Session');
require('dotenv').config();

// Job runs every minute
cron.schedule('*/1 * * * *', async () => {
  try {
    const holdMinutes = parseInt(process.env.RESERVATION_HOLD_MINUTES) || 15;
    const expiryDate = new Date(Date.now() - holdMinutes * 60 * 1000);
    // Find reservations that are still "reserved" and older than expiryDate
    const expired = await Registration.find({
      status: 'reserved',
      reservedAt: { $lt: expiryDate },
    });
    for (const reg of expired) {
      reg.status = 'expired';
      reg.expiredAt = new Date();
      reg.history.push({
        changedBy: null, // system
        fromStatus: 'reserved',
        toStatus: 'expired',
        at: new Date(),
      });
      await reg.save();
    }
    if (expired.length) console.log(`Expired ${expired.length} reservations`);
    // Capacity alerts – ensure alerts exist for sessions now at capacity
    const sessions = await Session.find();
    const Alert = require('../models/Alert');
    for (const s of sessions) {
      const used = await Registration.countDocuments({
        session: s._id,
        status: { $in: ['reserved', 'confirmed', 'checkedin'] },
      });
      const atCapacity = used >= s.capacity;
      const existingAlert = await Alert.findOne({ session: s._id, dismissedAt: null });
      if (atCapacity && !existingAlert) {
        await Alert.create({ session: s._id });
        console.log(`Created capacity alert for session ${s._id}`);
      }
      if (!atCapacity && existingAlert) {
        // auto‑dismiss when capacity freed
        existingAlert.dismissedAt = new Date();
        await existingAlert.save();
        console.log(`Auto‑dismissed alert for session ${s._id}`);
      }
    }
  } catch (err) {
    console.error('Reservation expiry job error:', err);
  }
});

module.exports = cron;
