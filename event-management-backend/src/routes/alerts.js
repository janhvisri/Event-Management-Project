const express = require('express');
const { listAlerts, dismissAlert } = require('../controllers/alertController');
const roleMiddleware = require('../middleware/roleMiddleware');

const router = express.Router();

// List alerts – organizer only
router.get('/', roleMiddleware('organizer'), listAlerts);

// Dismiss an alert – organizer only
router.patch('/:id/dismiss', roleMiddleware('organizer'), dismissAlert);

module.exports = router;
