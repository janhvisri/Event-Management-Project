const express = require('express');
const cors = require('cors');
const morgan = require('morgan');
const connectDB = require('./config/db');
const authMiddleware = require('./middleware/authMiddleware');
const errorHandler = require('./middleware/errorHandler');

// Import routers
const authRouter = require('./routes/auth');
const userRouter = require('./routes/users');
const eventRouter = require('./routes/events');
const sessionRouter = require('./routes/sessions');
const registrationRouter = require('./routes/registrations');
const dashboardRouter = require('./routes/dashboard');
const alertRouter = require('./routes/alerts');

const app = express();

// Connect to DB outside test environment (tests manage their own in-memory DB)
if (process.env.NODE_ENV !== 'test') {
  connectDB();
}

const allowedOrigins = process.env.CORS_ORIGIN
  ? process.env.CORS_ORIGIN.split(',').map((o) => o.trim()).filter(Boolean)
  : null;

app.use(
  cors({
    origin: allowedOrigins || true,
  })
);
app.use(express.json());
if (process.env.NODE_ENV !== 'test') {
  app.use(morgan('dev'));
}

// Basic security headers
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'no-referrer');
  next();
});

// Health check
app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok' });
});

// Public routes (auth)
app.use('/api/auth', authRouter);

// Protected routes – apply auth middleware first
app.use(authMiddleware);
app.use('/api/users', userRouter);
app.use('/api/events', eventRouter);
app.use('/api/sessions', sessionRouter);
app.use('/api/registrations', registrationRouter);
app.use('/api/dashboard', dashboardRouter);
app.use('/api/alerts', alertRouter);

// Error handling (must be after routes)
app.use(errorHandler);

module.exports = app;
