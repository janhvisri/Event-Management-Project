const jwt = require('jsonwebtoken');
const User = require('../models/User');
require('dotenv').config();

function sanitizeUser(user) {
  return {
    _id: user._id,
    email: user.email,
    role: user.role,
    createdAt: user.createdAt,
  };
}

function getOptionalCallerId(req) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) return null;
  try {
    const payload = jwt.verify(authHeader.split(' ')[1], process.env.JWT_SECRET);
    return payload.id || null;
  } catch {
    return null;
  }
}

// POST /api/auth/register
exports.register = async (req, res, next) => {
  try {
    const { email, password, role } = req.body;
    if (!email || !password) {
      return res.status(400).json({ message: 'Email and password required' });
    }
    if (String(password).length < 6) {
      return res
        .status(400)
        .json({ message: 'Password must be at least 6 characters' });
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    const requestedRole = role || 'staff';
    if (!['organizer', 'staff'].includes(requestedRole)) {
      return res.status(400).json({ message: 'Invalid role' });
    }

    // Prevent public self-registration as organizer once an organizer exists
    if (requestedRole === 'organizer') {
      const organizerCount = await User.countDocuments({ role: 'organizer' });
      if (organizerCount > 0) {
        const callerId = getOptionalCallerId(req);
        const caller = callerId ? await User.findById(callerId) : null;
        if (!caller || caller.role !== 'organizer') {
          return res.status(403).json({
            message: 'Only an organizer can create another organizer account',
          });
        }
      }
    }

    const existing = await User.findOne({ email: normalizedEmail });
    if (existing) {
      return res.status(409).json({ message: 'User already exists' });
    }

    const user = new User({ email: normalizedEmail, role: requestedRole });
    await user.setPassword(password);
    await user.save();

    const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET, {
      expiresIn: '7d',
    });
    res.status(201).json({ token, user: sanitizeUser(user) });
  } catch (err) {
    next(err);
  }
};

// POST /api/auth/login
exports.login = async (req, res, next) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ message: 'Email and password required' });
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    const user = await User.findOne({ email: normalizedEmail });
    if (!user) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }
    const valid = await user.validatePassword(password);
    if (!valid) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET, {
      expiresIn: '7d',
    });
    res.json({ token, user: sanitizeUser(user) });
  } catch (err) {
    next(err);
  }
};

// GET /api/auth/me
exports.me = async (req, res) => {
  res.json({ user: sanitizeUser(req.user) });
};
