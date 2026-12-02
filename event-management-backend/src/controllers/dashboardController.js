const Session = require('../models/Session');
const Registration = require('../models/Registration');
const moment = require('moment');

exports.getSummary = async (req, res, next) => {
  try {
    const todayStart = moment().startOf('day').toDate();
    const todayEnd = moment().endOf('day').toDate();
    const weekAgo = moment().subtract(7, 'days').toDate();
    const fourteenDaysStart = moment().subtract(13, 'days').startOf('day').toDate();

    const [
      sessionsToday,
      checkedInToday,
      expiredLastWeek,
      sessions,
      statusBreakdown,
      sessionStatusAgg,
      dailyCheckInAgg,
    ] = await Promise.all([
      Session.countDocuments({
        archived: false,
        startTime: { $gte: todayStart, $lte: todayEnd },
      }),
      Registration.countDocuments({
        status: 'checkedin',
        checkedInAt: { $gte: todayStart, $lte: todayEnd },
      }),
      Registration.countDocuments({
        status: 'expired',
        expiredAt: { $gte: weekAgo },
      }),
      Session.find({ archived: false }).populate('event', 'name'),
      Registration.aggregate([
        { $group: { _id: '$status', count: { $sum: 1 } } },
      ]),
      Registration.aggregate([
        {
          $group: {
            _id: { session: '$session', status: '$status' },
            count: { $sum: 1 },
          },
        },
      ]),
      Registration.aggregate([
        {
          $match: {
            status: 'checkedin',
            checkedInAt: { $gte: fourteenDaysStart, $lte: todayEnd },
          },
        },
        {
          $group: {
            _id: {
              $dateToString: { format: '%Y-%m-%d', date: '$checkedInAt' },
            },
            count: { $sum: 1 },
          },
        },
        { $sort: { _id: 1 } },
      ]),
    ]);

    const perSessionMap = new Map();
    sessions.forEach((s) => {
      perSessionMap.set(String(s._id), {
        sessionId: s._id,
        title: s.title,
        eventName: s.event?.name || 'Event',
        capacity: s.capacity,
        activeSeats: s.activeSeats,
        reserved: 0,
        confirmed: 0,
        checkedin: 0,
        expired: 0,
        cancelled: 0,
      });
    });

    sessionStatusAgg.forEach((row) => {
      const entry = perSessionMap.get(String(row._id.session));
      if (entry && row._id.status in entry) {
        entry[row._id.status] = row.count;
      }
    });

    const atCapacity = sessions.filter((s) => s.activeSeats >= s.capacity);

    const checkInCountMap = new Map(
      dailyCheckInAgg.map((d) => [d._id, d.count])
    );
    const checkInsLast14Days = [];
    for (let i = 13; i >= 0; i--) {
      const m = moment().subtract(i, 'days');
      const key = m.format('YYYY-MM-DD');
      checkInsLast14Days.push({
        date: key,
        label: m.format('MMM D'),
        count: checkInCountMap.get(key) || 0,
      });
    }

    res.json({
      sessionsToday,
      checkedInToday,
      expiredLastWeek,
      sessionsAtCapacity: atCapacity.length,
      capacitySessions: atCapacity.map((s) => ({ id: s._id, title: s.title })),
      statusBreakdown: statusBreakdown.reduce((acc, cur) => {
        acc[cur._id] = cur.count;
        return acc;
      }, {}),
      sessionBreakdown: Array.from(perSessionMap.values()),
      checkInsLast14Days,
    });
  } catch (err) {
    next(err);
  }
};
