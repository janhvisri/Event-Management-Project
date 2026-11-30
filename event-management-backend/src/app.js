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

// Connect to DB
connectDB();

// Middleware
app.use(cors());
app.use(express.json());
app.use(morgan('dev'));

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
