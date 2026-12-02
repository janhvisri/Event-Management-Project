const cron = require('node-cron');
const Registration = require('../models/Registration');
const Session = require('../models/Session');
const { syncCapacityAlertForSession } = require('../utils/capacityAlerts');
require('dotenv').config();

async function expireStaleReservations(holdMinutesOverride) {
  const holdMinutes =
    holdMinutesOverride !== undefined
      ? Number(holdMinutesOverride)
      : parseInt(process.env.RESERVATION_HOLD_MINUTES, 10) || 15;

  const expiryDate = new Date(Date.now() - holdMinutes * 60 * 1000);
  const candidates = await Registration.find({
    status: 'reserved',
    reservedAt: { $lt: expiryDate },
  });

  const touchedSessions = new Set();
  let expiredCount = 0;

  for (const reg of candidates) {
    const now = new Date();
    const updated = await Registration.findOneAndUpdate(
      { _id: reg._id, status: 'reserved' },
      {
        $set: { status: 'expired', expiredAt: now },
        $push: {
          history: {
            changedBy: null,
            fromStatus: 'reserved',
            toStatus: 'expired',
            note: `Holding window (${holdMinutes}m) elapsed`,
            at: now,
          },
        },
      },
      { new: true }
    );

    if (updated) {
      expiredCount += 1;
      await Session.releaseSeat(reg.session);
      touchedSessions.add(String(reg.session));
    }
  }

  for (const sessionId of touchedSessions) {
    await syncCapacityAlertForSession(sessionId);
  }

  return expiredCount;
}

let scheduledTask = null;

function startExpiryJob() {
  if (scheduledTask) return scheduledTask;
  scheduledTask = cron.schedule('*/1 * * * *', async () => {
    try {
      const count = await expireStaleReservations();
      if (count > 0) {
        console.log(`Expired ${count} stale reservations`);
      }
    } catch (err) {
      console.error('Reservation expiry job error:', err);
    }
  });
  return scheduledTask;
}

module.exports = { expireStaleReservations, startExpiryJob };
