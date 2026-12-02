const express = require('express');
const { getSummary } = require('../controllers/dashboardController');
const roleMiddleware = require('../middleware/roleMiddleware');

const router = express.Router();

// Dashboard summary (organizer only)
router.get('/summary', roleMiddleware('organizer'), getSummary);

module.exports = router;
