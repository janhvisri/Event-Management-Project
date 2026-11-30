// src/controllers/registrationController.js
const Registration = require('../models/Registration');
const Session = require('../models/Session');
const User = require('../models/User');
const mongoose = require('mongoose');

// Atomic seat reservation using Session.reserveSeat
// Returns the session document with incremented activeSeats if a seat is available,
// otherwise returns null.
const reserveSeatIfAvailable = async (sessionId) => {
  const Session = require('../models/Session');
  return Session.reserveSeat(sessionId);
};

// POST /api/registrations/:sessionId
exports.createRegistration = async (req, res, next) => {
  try {
    const { sessionId } = req.params;
    const { attendeeName, attendeeEmail } = req.body;
    // Attempt atomic seat reservation
    const session = await reserveSeatIfAvailable(sessionId);
    if (!session) {
      return res.status(400).json({ message: 'Session at full capacity' });
    }
    const registration = new Registration({
      session: sessionId,
      attendeeName,
      attendeeEmail,
    });
    try {
      await registration.save();
      res.status(201).json(registration);
    } catch (e) {
      // Roll back seat reservation if registration fails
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
    const { status } = req.body; // expected new status
    const validStatuses = ['reserved', 'confirmed', 'checkedin', 'expired', 'cancelled'];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({ message: 'Invalid status' });
    }
    const reg = await Registration.findById(id);
    if (!reg) return res.status(404).json({ message: 'Registration not found' });

    // Business rules
    const from = reg.status;
    if (from === 'checkedin') {
      return res.status(400).json({ message: 'Cannot change status after check‑in' });
    }
    if (status === 'expired') {
      return res.status(400).json({ message: 'Expired status set by system only' });
    }
    if (status === 'cancelled' && from === 'checkedin') {
      return res.status(400).json({ message: 'Cannot cancel after check‑in' });
    }
    // Transition handling (timestamps, history)
    const now = new Date();
    const update = { status };
    if (status === 'confirmed') update.confirmedAt = now;
    if (status === 'checkedin') update.checkedInAt = now;
    if (status === 'cancelled') update.cancelledAt = now;
    // push history entry
    update.history = reg.history.concat({
      changedBy: req.user._id,
      fromStatus: from,
      toStatus: status,
      at: now,
    });
    const updated = await Registration.findByIdAndUpdate(id, update, { new: true });
    res.json(updated);
  } catch (err) {
    next(err);
  }
};

// GET /api/registrations – search & filter (protected)
exports.searchRegistrations = async (req, res, next) => {
  try {
    const { query, eventId, sessionId, status, page = 1, limit = 20, sortBy = 'reservedAt', sortDir = 'desc' } = req.query;
    const filter = {};
    if (sessionId) filter.session = sessionId;
    if (status) filter.status = status;
    if (query) {
      const regex = new RegExp(query, 'i');
      filter.$or = [{ attendeeName: regex }, { attendeeEmail: regex }];
    }
    // If staff, limit to sessions they are assigned to
    if (req.user.role === 'staff') {
      const Assignment = require('../models/Assignment');
      const assignments = await Assignment.find({ staff: req.user._id }).select('session');
      const sessionIds = assignments.map(a => a.session);
      filter.session = { $in: sessionIds };
    }
    const total = await Registration.countDocuments(filter);
    const registrations = await Registration.find(filter)
      .sort({ [sortBy]: sortDir === 'asc' ? 1 : -1 })
      .skip((page - 1) * limit)
      .limit(parseInt(limit))
      .populate('session');
    res.json({ total, page: Number(page), limit: Number(limit), registrations });
  } catch (err) {
    next(err);
  }
};

// POST /api/registrations/:sessionId/import (CSV bulk import)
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
      for (const row of results) {
        const { attendeeName, attendeeEmail } = row;
        if (!attendeeName || !attendeeEmail) {
          report.push({ row, status: 'rejected', reason: 'Missing fields' });
          continue;
        }
        const exists = await Registration.findOne({ session: sessionId, attendeeEmail });
        if (exists) {
          report.push({ row, status: 'duplicate' });
          continue;
        }
        try {
          const canReserve = await checkCapacity(sessionId);
          if (!canReserve) {
            report.push({ row, status: 'rejected', reason: 'Capacity full' });
            continue;
          }
          const reg = new Registration({ session: sessionId, attendeeName, attendeeEmail });
          await reg.save();
          report.push({ row, status: 'created' });
        } catch (e) {
          report.push({ row, status: 'error', reason: e.message });
        }
      }
      res.json({ report });
    });
  } catch (err) {
    next(err);
  }
};

// GET /api/registrations/:sessionId/export (CSV export)
exports.exportCsv = async (req, res, next) => {
  try {
    const { sessionId } = req.params;
    const regs = await Registration.find({ session: sessionId }).lean();
    const { Parser } = require('json2csv');
    const fields = ['attendeeName', 'attendeeEmail', 'status', 'reservedAt', 'confirmedAt', 'checkedInAt'];
    const parser = new Parser({ fields });
    const csv = parser.parse(regs);
    res.header('Content-Type', 'text/csv');
    res.attachment('registrations.csv');
    res.send(csv);
  } catch (err) {
    next(err);
  }
};
