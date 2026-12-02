const Alert = require('../models/Alert');
const Session = require('../models/Session');

/**
 * Synchronizes capacity alerts for a given session:
 * - If activeSeats >= capacity (and session not archived): ensure an activeCycle alert exists.
 *   If the previous alert was dismissed and a seat later freed (activeCycle became false),
 *   filling back up creates a fresh alert so it reappears.
 * - If activeSeats < capacity: close any activeCycle alerts (setting activeCycle: false
 *   and auto-dismissing if not already dismissed).
 */
async function syncCapacityAlertForSession(sessionId) {
  const session = await Session.findById(sessionId);
  if (!session || session.archived) return null;

  const isAtCapacity = session.activeSeats >= session.capacity;

  if (isAtCapacity) {
    const existingCycleAlert = await Alert.findOne({
      session: sessionId,
      activeCycle: true,
    });
    if (!existingCycleAlert) {
      return Alert.create({
        session: sessionId,
        type: 'capacity',
        activeCycle: true,
      });
    }
    return existingCycleAlert;
  }

  // Seats freed below capacity: end the current capacity alert cycle
  await Alert.updateMany(
    { session: sessionId, activeCycle: true },
    {
      $set: {
        activeCycle: false,
        dismissedAt: new Date(),
      },
    }
  );
  return null;
}

module.exports = { syncCapacityAlertForSession };
