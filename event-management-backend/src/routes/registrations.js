const express = require('express');
const { createRegistration, changeStatus, searchRegistrations, importCsv, exportCsv } = require('../controllers/registrationController');
const authMiddleware = require('../middleware/authMiddleware');
const roleMiddleware = require('../middleware/roleMiddleware');
const multer = require('multer');
const upload = multer({ dest: 'uploads/' });

const router = express.Router();

// All registration routes are protected
router.use(authMiddleware);

// Create a reservation for a session
router.post('/:sessionId', createRegistration);

// Change registration status (organizer or staff on assigned session)
router.patch('/:id/status', changeStatus);

// Search / filter registrations (both roles)
router.get('/', searchRegistrations);

// Bulk CSV import (organizer only)
router.post('/:sessionId/import', roleMiddleware('organizer'), upload.single('file'), importCsv);

// Export CSV for a session (organizer or assigned staff)
router.get('/:sessionId/export', exportCsv);

module.exports = router;
