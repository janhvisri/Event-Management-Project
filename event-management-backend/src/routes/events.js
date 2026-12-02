const express = require('express');
const {
  createEvent,
  getEvents,
  getEventById,
  updateEvent,
  toggleArchive,
} = require('../controllers/eventController');
const roleMiddleware = require('../middleware/roleMiddleware');

const router = express.Router();

// Create (organizer only)
router.post('/', roleMiddleware('organizer'), createEvent);

// List events (non-archived by default; ?includeArchived=true for organizer)
router.get('/', getEvents);

// Single event
router.get('/:id', getEventById);

// Update event (organizer only)
router.patch('/:id', roleMiddleware('organizer'), updateEvent);

// Archive / restore (organizer only)
router.patch('/:id/archive', roleMiddleware('organizer'), toggleArchive);

module.exports = router;
