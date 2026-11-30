// src/controllers/eventController.js
const Event = require('../models/Event');

// Create a new event (organizer only)
exports.createEvent = async (req, res, next) => {
  try {
    const event = new Event(req.body);
    await event.save();
    res.status(201).json(event);
  } catch (err) {
    next(err);
  }
};

// Get all non‑archived events (visible to both roles)
exports.getEvents = async (req, res, next) => {
  try {
    const events = await Event.find({ archived: false });
    res.json(events);
  } catch (err) {
    next(err);
  }
};

// Update an event (organizer only)
exports.updateEvent = async (req, res, next) => {
  try {
    const updated = await Event.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!updated) return res.status(404).json({ message: 'Event not found' });
    res.json(updated);
  } catch (err) {
    next(err);
  }
};

// Archive / restore (organizer only)
exports.toggleArchive = async (req, res, next) => {
  try {
    const event = await Event.findById(req.params.id);
    if (!event) return res.status(404).json({ message: 'Event not found' });
    event.archived = !event.archived;
    await event.save();
    res.json(event);
  } catch (err) {
    next(err);
  }
};
