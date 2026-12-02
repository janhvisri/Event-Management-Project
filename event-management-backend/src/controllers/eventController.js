const Event = require('../models/Event');

// Create a new event (organizer only)
exports.createEvent = async (req, res, next) => {
  try {
    const { name, description, startDate, endDate, venue } = req.body;
    if (!name || !startDate || !endDate) {
      return res
        .status(400)
        .json({ message: 'Event name, startDate, and endDate are required' });
    }
    if (new Date(endDate) < new Date(startDate)) {
      return res
        .status(400)
        .json({ message: 'End date cannot be earlier than start date' });
    }
    const event = new Event({ name, description, startDate, endDate, venue });
    await event.save();
    res.status(201).json(event);
  } catch (err) {
    next(err);
  }
};

// Get events (non-archived by default; pass ?includeArchived=true for organizers to view all)
exports.getEvents = async (req, res, next) => {
  try {
    const includeArchived =
      req.query.includeArchived === 'true' && req.user?.role === 'organizer';
    const filter = includeArchived ? {} : { archived: false };
    const events = await Event.find(filter).sort({ startDate: 1 });
    res.json(events);
  } catch (err) {
    next(err);
  }
};

// Get single event by ID
exports.getEventById = async (req, res, next) => {
  try {
    const event = await Event.findById(req.params.id);
    if (!event) return res.status(404).json({ message: 'Event not found' });
    res.json(event);
  } catch (err) {
    next(err);
  }
};

// Update an event (organizer only)
exports.updateEvent = async (req, res, next) => {
  try {
    const { name, description, startDate, endDate, venue } = req.body;
    if (startDate && endDate && new Date(endDate) < new Date(startDate)) {
      return res
        .status(400)
        .json({ message: 'End date cannot be earlier than start date' });
    }
    const updates = {};
    if (name !== undefined) updates.name = name;
    if (description !== undefined) updates.description = description;
    if (startDate !== undefined) updates.startDate = startDate;
    if (endDate !== undefined) updates.endDate = endDate;
    if (venue !== undefined) updates.venue = venue;

    const updated = await Event.findByIdAndUpdate(req.params.id, updates, {
      new: true,
      runValidators: true,
    });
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
