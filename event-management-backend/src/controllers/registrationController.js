const Registration = require('../models/Registration');
const Session = require('../models/Session');
const Assignment = require('../models/Assignment');
const { syncCapacityAlertForSession } = require('../utils/capacityAlerts');

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const ALLOWED_TRANSITIONS = {
  reserved: ['confirmed', 'cancelled'],
  confirmed: ['checkedin', 'cancelled'],
  checkedin: [],
  expired: [],
  cancelled: [],
};

async function ensureSessionAccess(user, sessionId) {
  if (user.role === 'organizer') return;
  const assigned = await Assignment.exists({
    session: sessionId,
    staff: user._id,
  });
  if (!assigned) {
    throw { status: 403, message: 'You are not assigned to this session' };
  }
}

function getTransitionRejectionReason(from, to) {
  if (to === 'expired') {
    return 'Expired status is managed automatically by the system';
  }
  if (from === to) {
    return `Registration is already ${to}`;
  }
  if (from === 'checkedin') {
    return 'Cannot change or cancel a registration once it is Checked In';
  }
  if (from === 'expired') {
    return 'Expired reservations cannot be modified; create a new reservation instead';
  }
  if (from === 'cancelled') {
    return 'Cancelled registrations cannot be reopened';
  }
  if (from === 'reserved' && to === 'checkedin') {
    return 'Registration must be Confirmed before it can be Checked In';
  }
  return `Invalid status transition from ${from} to ${to}`;
}

// POST /api/registrations/:sessionId
exports.createRegistration = async (req, res, next) => {
  try {
    const { sessionId } = req.params;
    const { attendeeName, attendeeEmail } = req.body;

    if (!attendeeName || !attendeeEmail) {
      return res
        .status(400)
        .json({ message: 'Attendee name and email are required' });
    }
    const normalizedEmail = String(attendeeEmail).trim().toLowerCase();
    if (!EMAIL_REGEX.test(normalizedEmail)) {
      return res.status(400).json({ message: 'Invalid attendee email format' });
    }

    await ensureSessionAccess(req.user, sessionId);

    const existingActive = await Registration.findOne({
      session: sessionId,
      attendeeEmail: normalizedEmail,
      status: { $in: ['reserved', 'confirmed', 'checkedin'] },
    });
    if (existingActive) {
      return res.status(409).json({
        message: 'This email already has an active registration for this session',
      });
    }

    const session = await Session.reserveSeat(sessionId);
    if (!session) {
      return res
        .status(400)
        .json({ message: 'Session at full capacity or unavailable' });
    }

    const now = new Date();
    const registration = new Registration({
      session: sessionId,
      attendeeName: String(attendeeName).trim(),
      attendeeEmail: normalizedEmail,
      status: 'reserved',
      reservedAt: now,
      history: [
        {
          changedBy: req.user._id,
          fromStatus: null,
          toStatus: 'reserved',
          at: now,
        },
      ],
    });

    try {
      await registration.save();
      await syncCapacityAlertForSession(sessionId);
      res.status(201).json(registration);
    } catch (e) {
      await Session.releaseSeat(sessionId);
      throw e;
    }
  } catch (err) {
    next(err);
  }
};

// PATCH /api/registrations/:id/status
exports.changeStatus = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { status, note } = req.body;
    const validStatuses = [
      'reserved',
      'confirmed',
      'checkedin',
      'expired',
      'cancelled',
    ];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({ message: 'Invalid status value' });
    }

    const reg = await Registration.findById(id);
    if (!reg) {
      return res.status(404).json({ message: 'Registration not found' });
    }

    await ensureSessionAccess(req.user, reg.session);

    const from = reg.status;
    const allowed = ALLOWED_TRANSITIONS[from] || [];
    if (!allowed.includes(status)) {
      return res
        .status(400)
        .json({ message: getTransitionRejectionReason(from, status) });
    }

    const now = new Date();
    const setFields = { status };
    if (status === 'confirmed') setFields.confirmedAt = now;
    if (status === 'checkedin') setFields.checkedInAt = now;
    if (status === 'cancelled') setFields.cancelledAt = now;

    const historyEntry = {
      changedBy: req.user._id,
      fromStatus: from,
      toStatus: status,
      at: now,
    };
    if (note && String(note).trim()) {
      historyEntry.note = String(note).trim();
    }

    const updated = await Registration.findOneAndUpdate(
      { _id: id, status: from },
      {
        $set: setFields,
        $push: { history: historyEntry },
      },
      { new: true }
    )
      .populate('session')
      .populate('history.changedBy', 'email role');

    if (!updated) {
      return res.status(409).json({
        message: 'Registration status changed concurrently; please retry',
      });
    }

    if (status === 'cancelled') {
      await Session.releaseSeat(reg.session);
      await syncCapacityAlertForSession(reg.session);
    }

    res.json(updated);
  } catch (err) {
    next(err);
  }
};

// POST /api/registrations/:id/notes (immutable append-only staff/organizer note)
exports.addNote = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { note } = req.body;
    if (!note || !String(note).trim()) {
      return res.status(400).json({ message: 'Note text is required' });
    }

    const reg = await Registration.findById(id);
    if (!reg) {
      return res.status(404).json({ message: 'Registration not found' });
    }

    await ensureSessionAccess(req.user, reg.session);

    const updated = await Registration.findByIdAndUpdate(
      id,
      {
        $push: {
          history: {
            changedBy: req.user._id,
            fromStatus: reg.status,
            toStatus: reg.status,
            note: String(note).trim(),
            at: new Date(),
          },
        },
      },
      { new: true }
    )
      .populate('session')
      .populate('history.changedBy', 'email role');

    res.status(201).json(updated);
  } catch (err) {
    next(err);
  }
};

// GET /api/registrations – server-side search, filter, sort, pagination
exports.searchRegistrations = async (req, res, next) => {
  try {
    const {
      query,
      eventId,
      sessionId,
      status,
      page = 1,
      limit = 20,
      sortBy = 'reservedAt',
      sortDir = 'desc',
    } = req.query;

    const filter = {};
    if (status) filter.status = status;

    if (query) {
      const regex = new RegExp(String(query).trim(), 'i');
      filter.$or = [{ attendeeName: regex }, { attendeeEmail: regex }];
    }

    let allowedSessionIds = null;

    if (req.user.role === 'staff') {
      const assignments = await Assignment.find({ staff: req.user._id }).select(
        'session'
      );
      allowedSessionIds = assignments.map((a) => String(a.session));
    }

    if (eventId) {
      const eventSessions = await Session.find({ event: eventId }).select('_id');
      const eventSessionIds = eventSessions.map((s) => String(s._id));
      allowedSessionIds =
        allowedSessionIds === null
          ? eventSessionIds
          : allowedSessionIds.filter((id) => eventSessionIds.includes(id));
    }

    if (sessionId) {
      if (allowedSessionIds !== null && !allowedSessionIds.includes(String(sessionId))) {
        return res.json({
          total: 0,
          page: Number(page),
          limit: Number(limit),
          registrations: [],
        });
      }
      filter.session = sessionId;
    } else if (allowedSessionIds !== null) {
      filter.session = { $in: allowedSessionIds };
    }

    const allowedSortFields = ['reservedAt', 'status', 'session'];
    const safeSortBy = allowedSortFields.includes(sortBy) ? sortBy : 'reservedAt';
    const safeLimit = Math.max(1, Math.min(300, parseInt(limit, 10) || 20));
    const safePage = Math.max(1, parseInt(page, 10) || 1);

    const [total, registrations] = await Promise.all([
      Registration.countDocuments(filter),
      Registration.find(filter)
        .sort({ [safeSortBy]: sortDir === 'asc' ? 1 : -1 })
        .skip((safePage - 1) * safeLimit)
        .limit(safeLimit)
        .populate('session')
        .populate('history.changedBy', 'email role'),
    ]);

    res.json({ total, page: safePage, limit: safeLimit, registrations });
  } catch (err) {
    next(err);
  }
};

// POST /api/registrations/:sessionId/import (CSV bulk import, organizer only)
exports.importCsv = async (req, res, next) => {
  try {
    const { sessionId } = req.params;
    if (!req.file) return res.status(400).json({ message: 'CSV file required' });

    const csv = require('csv-parser');
    const fs = require('fs');
    const results = [];
    const report = [];

    const stream = fs.createReadStream(req.file.path).pipe(csv());
    stream.on('data', (data) => results.push(data));

    stream.on('end', async () => {
      try {
        for (const row of results) {
          const attendeeName = (row.attendeeName || '').trim();
          const attendeeEmail = (row.attendeeEmail || '').trim().toLowerCase();

          if (!attendeeName || !attendeeEmail) {
            report.push({
              row,
              status: 'rejected',
              reason: 'Missing attendeeName or attendeeEmail',
            });
            continue;
          }

          if (!EMAIL_REGEX.test(attendeeEmail)) {
            report.push({
              row,
              status: 'rejected',
              reason: 'Invalid email address',
            });
            continue;
          }

          const exists = await Registration.findOne({
            session: sessionId,
            attendeeEmail,
            status: { $in: ['reserved', 'confirmed', 'checkedin'] },
          });

          if (exists) {
            report.push({ row, status: 'duplicate' });
            continue;
          }

          const session = await Session.reserveSeat(sessionId);
          if (!session) {
            report.push({
              row,
              status: 'rejected',
              reason: 'Capacity full or session unavailable',
            });
            continue;
          }

          try {
            const now = new Date();
            const reg = new Registration({
              session: sessionId,
              attendeeName,
              attendeeEmail,
              status: 'reserved',
              reservedAt: now,
              history: [
                {
                  changedBy: req.user._id,
                  fromStatus: null,
                  toStatus: 'reserved',
                  note: 'Bulk CSV import',
                  at: now,
                },
              ],
            });
            await reg.save();
            report.push({ row, status: 'created' });
          } catch (error) {
            await Session.releaseSeat(sessionId);
            report.push({
              row,
              status: 'error',
              reason: error.message,
            });
          }
        }

        await syncCapacityAlertForSession(sessionId);
        res.json({ report });
      } catch (error) {
        next(error);
      } finally {
        fs.unlink(req.file.path, () => {});
      }
    });

    stream.on('error', (error) => {
      fs.unlink(req.file.path, () => {});
      next(error);
    });
  } catch (err) {
    next(err);
  }
};

// GET /api/registrations/:sessionId/export (CSV export)
exports.exportCsv = async (req, res, next) => {
  try {
    const { sessionId } = req.params;
    await ensureSessionAccess(req.user, sessionId);

    const regs = await Registration.find({ session: sessionId }).lean();
    const { Parser } = require('json2csv');
    const fields = [
      'attendeeName',
      'attendeeEmail',
      'status',
      'reservedAt',
      'confirmedAt',
      'checkedInAt',
      'cancelledAt',
      'expiredAt',
    ];
    const parser = new Parser({ fields });
    const csv = regs.length > 0 ? parser.parse(regs) : `${fields.join(',')}\n`;
    res.header('Content-Type', 'text/csv');
    res.attachment('registrations.csv');
    res.send(csv);
  } catch (err) {
    next(err);
  }
};
