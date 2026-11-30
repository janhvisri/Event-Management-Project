const express = require('express');
const { getSummary } = require('../controllers/dashboardController');

const router = express.Router();

// Dashboard summary (organizer only)
router.get('/summary', getSummary);

module.exports = router;
