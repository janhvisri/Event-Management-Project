const express = require('express');
const {
  createSession,
  getSessionsByEvent,
  updateSession,
  toggleArchive,
  deleteSession,
  assignStaff,
  removeAssignment,
  getAllAssignments,
  getMyAssignedSessions,
} = require('../controllers/sessionController');
const roleMiddleware = require('../middleware/roleMiddleware');

const router = express.Router();

// Static routes MUST come before parameterized routes
router.get('/my-assignments', getMyAssignedSessions);
router.get('/assignments', roleMiddleware('organizer'), getAllAssignments);

// List sessions for an event (both roles)
router.get('/event/:eventId', getSessionsByEvent);

// Create session (organizer only)
router.post('/:eventId', roleMiddleware('organizer'), createSession);

// Update session (organizer only)
router.patch('/:id', roleMiddleware('organizer'), updateSession);

// Archive / restore session (organizer only)
router.patch('/:id/archive', roleMiddleware('organizer'), toggleArchive);

// Delete session (organizer only)
router.delete('/:id', roleMiddleware('organizer'), deleteSession);

// Assign / remove staff for a session (organizer only)
router.post('/:sessionId/assign', roleMiddleware('organizer'), assignStaff);
router.delete(
  '/:sessionId/assign/:staffId',
  roleMiddleware('organizer'),
  removeAssignment
);

module.exports = router;
