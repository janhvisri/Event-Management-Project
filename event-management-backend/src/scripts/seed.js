// src/scripts/seed.js
const mongoose = require('mongoose');
const dotenv = require('dotenv');
dotenv.config();

const connectDB = require('../config/db');
const User = require('../models/User');
const Event = require('../models/Event');
const Session = require('../models/Session');
const Registration = require('../models/Registration');
const Assignment = require('../models/Assignment');

const run = async () => {
  try {
    if (!process.env.MONGO_URI) {
      console.error('❌ MONGO_URI not set in .env – please replace the placeholder with your MongoDB Atlas connection string.');
      process.exit(1);
    }
    await connectDB();

    // Optional clean‑up of previous data
    await Promise.all([
      User.deleteMany({}),
      Event.deleteMany({}),
      Session.deleteMany({}),
      Registration.deleteMany({}),
      Assignment.deleteMany({}),
    ]);

    // Organizer user
    const organizer = new User({
      email: 'admin@example.com',
      role: 'organizer',
    });
    await organizer.setPassword('admin123');
    await organizer.save();
    console.log('✅ Organizer created (admin@example.com / admin123)');

    // Staff user (check‑in staff)
    const staff = new User({
      email: 'staff@example.com',
      role: 'staff',
    });
    await staff.setPassword('staff123');
    await staff.save();
    console.log('✅ Staff user created (staff@example.com / staff123)');

    // Sample event
    const event = new Event({
      name: 'Demo Conference',
      description: 'A sample event created by the seed script',
      startDate: new Date(),
      endDate: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000), // +3 days
      venue: 'Virtual',
    });
    await event.save();
    console.log('✅ Event created:', event.name);

    // Sample session
    const session = new Session({
      event: event._id,
      title: 'Intro to MERN',
      startTime: new Date(Date.now() + 2 * 60 * 60 * 1000), // 2 h from now
      durationMinutes: 120,
      location: 'Online Zoom',
      capacity: 30,
      activeSeats: 2,
    });
    await session.save();
    console.log('✅ Session created:', session.title);

    // Assignment: assign staff to the session
    const assignment = new Assignment({
      session: session._id,
      staff: staff._id,
    });
    await assignment.save();
    console.log('✅ Assignment created linking staff to session');

    // Sample registrations
    const reg1 = new Registration({
      session: session._id,
      attendeeName: 'Alice Example',
      attendeeEmail: 'alice@example.com',
      status: 'reserved',
      history: [
        {
          changedBy: organizer._id,
          fromStatus: null,
          toStatus: 'reserved',
          note: 'Seeded reservation',
        },
      ],
    });
    await reg1.save();

    const now = new Date();
    const reg2 = new Registration({
      session: session._id,
      attendeeName: 'Bob Example',
      attendeeEmail: 'bob@example.com',
      status: 'confirmed',
      confirmedAt: now,
      history: [
        {
          changedBy: organizer._id,
          fromStatus: null,
          toStatus: 'reserved',
          note: 'Seeded reservation',
        },
        {
          changedBy: organizer._id,
          fromStatus: 'reserved',
          toStatus: 'confirmed',
          note: 'Confirmed attendance',
          at: now,
        },
      ],
    });
    await reg2.save();

    console.log('✅ 2 sample registrations added');
    console.log('✅ Seed data ready!');
    process.exit(0);
  } catch (err) {
    console.error('❌ Seed error:', err);
    process.exit(1);
  }
};

run();
