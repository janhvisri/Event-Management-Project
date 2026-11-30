// src/controllers/dashboardController.js
const Session = require('../models/Session');
const Registration = require('../models/Registration');
const Alert = require('../models/Alert'); // We'll create a simple Alert model later
const moment = require('moment');

// Helper to count registrations per status for a session
const countByStatus = async (sessionId) => {
  const counts = await Registration.aggregate([
    { $match: { session: sessionId } },
    { $group: { _id: '$status', count: { $sum: 1 } } },
  ]);
  const result = {};
  counts.forEach(c => { result[c._id] = c.count; });
  return result;
};

exports.getSummary = async (req, res, next) => {
  try {
    const todayStart = moment().startOf('day').toDate();
    const todayEnd = moment().endOf('day').toDate();
    const weekAgo = moment().subtract(7, 'days').toDate();

    // Sessions happening today (based on startTime)
    const sessionsToday = await Session.countDocuments({
      startTime: { $gte: todayStart, $lte: todayEnd },
    });

    // Attendees checked in today
    const checkedInToday = await Registration.countDocuments({
      status: 'checkedin',
      checkedInAt: { $gte: todayStart, $lte: todayEnd },
    });

    // Registrations expired in the last week
    const expiredLastWeek = await Registration.countDocuments({
      status: 'expired',
      expiredAt: { $gte: weekAgo },
    });

    // Sessions currently at capacity (reserved+confirmed+checkedin == capacity)
    const sessions = await Session.find();
    const atCapacity = [];
    for (const s of sessions) {
      const used = await Registration.countDocuments({
        session: s._id,
        status: { $in: ['reserved', 'confirmed', 'checkedin'] },
      });
      if (used >= s.capacity) atCapacity.push(s);
    }

    // Breakdown by status for all registrations (optional)
    const statusBreakdown = await Registration.aggregate([
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]);

    res.json({
      sessionsToday,
      checkedInToday,
      expiredLastWeek,
      sessionsAtCapacity: atCapacity.length,
      capacitySessions: atCapacity.map(s => ({ id: s._id, title: s.title })),
      statusBreakdown: statusBreakdown.reduce((acc, cur) => { acc[cur._id] = cur.count; return acc; }, {}),
    });
  } catch (err) {
    next(err);
  }
};
