const express = require('express');
const { createSession, getSessionsByEvent, updateSession, toggleArchive, assignStaff } = require('../controllers/sessionController');
const roleMiddleware = require('../middleware/roleMiddleware');

const router = express.Router();

// Create session (organizer only)
router.post('/:eventId', roleMiddleware('organizer'), createSession);

// List sessions for an event (both roles)
router.get('/event/:eventId', getSessionsByEvent);

// Update session (organizer only)
router.patch('/:id', roleMiddleware('organizer'), updateSession);

// Archive / restore session (organizer only)
router.patch('/:id/archive', roleMiddleware('organizer'), toggleArchive);

// Assign staff to session (organizer only)
router.post('/:sessionId/assign', roleMiddleware('organizer'), assignStaff);

module.exports = router;
