const express = require('express');
const { getAllUsers } = require('../controllers/userController');
const roleMiddleware = require('../middleware/roleMiddleware');

const router = express.Router();

// Only organizers can list all users (example)
router.get('/', roleMiddleware('organizer'), getAllUsers);

module.exports = router;
