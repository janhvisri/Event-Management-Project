const express = require('express');
const { createEvent, getEvents, updateEvent, toggleArchive } = require('../controllers/eventController');
const roleMiddleware = require('../middleware/roleMiddleware');

const router = express.Router();

// Create (organizer only)
router.post('/', roleMiddleware('organizer'), createEvent);

// List events (both roles, non‑archived)
router.get('/', getEvents);

// Update event (organizer only)
router.patch('/:id', roleMiddleware('organizer'), updateEvent);

// Archive / restore (organizer only)
router.patch('/:id/archive', roleMiddleware('organizer'), toggleArchive);

module.exports = router;
