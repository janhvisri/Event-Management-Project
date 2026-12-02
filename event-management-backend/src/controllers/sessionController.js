const Session = require('../models/Session');
const Event = require('../models/Event');
const Assignment = require('../models/Assignment');
const Registration = require('../models/Registration');
const Alert = require('../models/Alert');
const User = require('../models/User');
const { syncCapacityAlertForSession } = require('../utils/capacityAlerts');

// Create a session (organizer only)
exports.createSession = async (req, res, next) => {
  try {
    const eventId = req.params.eventId || req.body.event;
    const event = await Event.findById(eventId);
    if (!event) {
      return res.status(404).json({ message: 'Parent event not found' });
    }

    const { title, startTime, durationMinutes, location, capacity } = req.body;
    if (!title || !startTime || !durationMinutes || !capacity) {
      return res.status(400).json({
        message: 'Title, startTime, durationMinutes, and capacity are required',
      });
    }
    if (Number(capacity) < 1 || Number(durationMinutes) < 1) {
      return res.status(400).json({
        message: 'Capacity and durationMinutes must be at least 1',
      });
    }

    const session = new Session({
      event: eventId,
      title,
      startTime,
      durationMinutes,
      location,
      capacity,
    });
    await session.save();
    res.status(201).json(session);
  } catch (err) {
    next(err);
  }
};

// List sessions for an event (both roles, non-archived)
exports.getSessionsByEvent = async (req, res, next) => {
  try {
    const { eventId } = req.params;
    const sessions = await Session.find({
      event: eventId,
      archived: false,
    }).sort({ startTime: 1 });
    res.json(sessions);
  } catch (err) {
    next(err);
  }
};

// Update a session (organizer only)
exports.updateSession = async (req, res, next) => {
  try {
    const existing = await Session.findById(req.params.id);
    if (!existing) return res.status(404).json({ message: 'Session not found' });

    const { title, startTime, durationMinutes, location, capacity } = req.body;
    if (capacity !== undefined && Number(capacity) < existing.activeSeats) {
      return res.status(400).json({
        message: `Cannot reduce capacity (${capacity}) below currently active seats (${existing.activeSeats})`,
      });
    }

    if (title !== undefined) existing.title = title;
    if (startTime !== undefined) existing.startTime = startTime;
    if (durationMinutes !== undefined) existing.durationMinutes = durationMinutes;
    if (location !== undefined) existing.location = location;
    if (capacity !== undefined) existing.capacity = capacity;

    await existing.save();
    await syncCapacityAlertForSession(existing._id);
    res.json(existing);
  } catch (err) {
    next(err);
  }
};

// Archive / restore a session (organizer only)
exports.toggleArchive = async (req, res, next) => {
  try {
    const session = await Session.findById(req.params.id);
    if (!session) return res.status(404).json({ message: 'Session not found' });
    session.archived = !session.archived;
    await session.save();
    res.json(session);
  } catch (err) {
    next(err);
  }
};

// Delete a session and clean up related records (organizer only)
exports.deleteSession = async (req, res, next) => {
  try {
    const session = await Session.findById(req.params.id);
    if (!session) return res.status(404).json({ message: 'Session not found' });

    await Promise.all([
      Registration.deleteMany({ session: session._id }),
      Assignment.deleteMany({ session: session._id }),
      Alert.deleteMany({ session: session._id }),
      Session.deleteOne({ _id: session._id }),
    ]);

    res.json({ message: 'Session deleted', id: session._id });
  } catch (err) {
    next(err);
  }
};

// Assign staff to a session (organizer only)
exports.assignStaff = async (req, res, next) => {
  try {
    const { sessionId } = req.params;
    const { staffId } = req.body;

    const [session, staffUser] = await Promise.all([
      Session.findById(sessionId),
      User.findById(staffId),
    ]);

    if (!session) return res.status(404).json({ message: 'Session not found' });
    if (!staffUser || staffUser.role !== 'staff') {
      return res.status(400).json({ message: 'Valid staff user required' });
    }

    const existing = await Assignment.findOne({
      session: sessionId,
      staff: staffId,
    });
    if (existing) {
      return res
        .status(409)
        .json({ message: 'Staff member is already assigned to this session' });
    }

    const assignment = new Assignment({ session: sessionId, staff: staffId });
    await assignment.save();
    const populated = await Assignment.findById(assignment._id)
      .populate('staff', 'email role')
      .populate({
        path: 'session',
        populate: { path: 'event', select: 'name' },
      });
    res.status(201).json(populated);
  } catch (err) {
    next(err);
  }
};

// Remove a staff assignment (organizer only)
exports.removeAssignment = async (req, res, next) => {
  try {
    const { sessionId, staffId } = req.params;
    const deleted = await Assignment.findOneAndDelete({
      session: sessionId,
      staff: staffId,
    });
    if (!deleted) {
      return res.status(404).json({ message: 'Assignment not found' });
    }
    res.json({ message: 'Assignment removed', sessionId, staffId });
  } catch (err) {
    next(err);
  }
};

// List all assignments (organizer only)
exports.getAllAssignments = async (req, res, next) => {
  try {
    const assignments = await Assignment.find()
      .populate('staff', 'email role createdAt')
      .populate({
        path: 'session',
        populate: { path: 'event', select: 'name venue' },
      })
      .sort({ createdAt: -1 });
    res.json(assignments);
  } catch (err) {
    next(err);
  }
};

// List all sessions assigned to the current authenticated staff member
exports.getMyAssignedSessions = async (req, res, next) => {
  try {
    const assignments = await Assignment.find({ staff: req.user._id }).select(
      'session'
    );
    const sessionIds = assignments.map((a) => a.session);
    const sessions = await Session.find({
      _id: { $in: sessionIds },
      archived: false,
    })
      .populate('event', 'name venue startDate endDate archived')
      .sort({ startTime: 1 });
    res.json(sessions);
  } catch (err) {
    next(err);
  }
};
