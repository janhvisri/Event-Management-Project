// Placeholder user controller
// In a real app you would add CRUD ops, list users, etc.

exports.getAllUsers = async (req, res, next) => {
  try {
    // Example: only organizers can list all users
    const users = await require('../models/User').find().select('-passwordHash');
    res.json(users);
  } catch (err) {
    next(err);
  }
};
