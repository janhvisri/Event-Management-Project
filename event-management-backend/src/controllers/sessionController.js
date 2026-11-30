// src/controllers/sessionController.js
const Session = require('../models/Session');
const Assignment = require('../models/Assignment');

// Create a session (organizer only)
exports.createSession = async (req, res, next) => {
  try {
    const session = new Session(req.body);
    await session.save();
    res.status(201).json(session);
  } catch (err) {
    next(err);
  }
};

// List sessions for an event (both roles, non‑archived)
exports.getSessionsByEvent = async (req, res, next) => {
  try {
    const { eventId } = req.params;
    const sessions = await Session.find({ event: eventId, archived: false });
    res.json(sessions);
  } catch (err) {
    next(err);
  }
};

// Update a session (organizer only)
exports.updateSession = async (req, res, next) => {
  try {
    const updated = await Session.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!updated) return res.status(404).json({ message: 'Session not found' });
    res.json(updated);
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

// Assign staff to a session (organizer only)
exports.assignStaff = async (req, res, next) => {
  try {
    const { sessionId } = req.params;
    const { staffId } = req.body;
    const assignment = new Assignment({ session: sessionId, staff: staffId });
    await assignment.save();
    res.status(201).json(assignment);
  } catch (err) {
    next(err);
  }
};
