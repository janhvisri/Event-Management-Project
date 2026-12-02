process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = process.env.JWT_SECRET || 'test_jwt_secret_12345';

const fs = require('fs');
const path = require('path');
const request = require('supertest');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');

const app = require('../src/app');
const Registration = require('../src/models/Registration');
const Session = require('../src/models/Session');
const { expireStaleReservations } = require('../src/jobs/reservationExpiry');

let mongoServer;
let orgToken;
let staffToken;
let staffId;
let unassignedStaffToken;

beforeAll(async () => {
  mongoServer = await MongoMemoryServer.create({
    binary: { version: '5.0.19' },
  });
  await mongoose.connect(mongoServer.getUri());
}, 30000);

afterAll(async () => {
  await mongoose.disconnect();
  if (mongoServer) {
    await mongoServer.stop();
  }
});

describe('Event Registration System End-to-End API', () => {
  let eventId;
  let sessionId;
  let regId;

  test('1. Accounts, roles, /me, and privilege escalation prevention', async () => {
    // First organizer bootstrap succeeds
    const orgRes = await request(app).post('/api/auth/register').send({
      email: 'organizer@test.com',
      password: 'password123',
      role: 'organizer',
    });
    expect(orgRes.statusCode).toBe(201);
    expect(orgRes.body.user.role).toBe('organizer');
    orgToken = orgRes.body.token;

    // Public attempt to register a second organizer must be rejected
    const rogueOrg = await request(app).post('/api/auth/register').send({
      email: 'rogue@test.com',
      password: 'password123',
      role: 'organizer',
    });
    expect(rogueOrg.statusCode).toBe(403);

    // Register check-in staff 1 & 2
    const staffRes = await request(app).post('/api/auth/register').send({
      email: 'staff1@test.com',
      password: 'password123',
      role: 'staff',
    });
    expect(staffRes.statusCode).toBe(201);
    staffToken = staffRes.body.token;
    staffId = staffRes.body.user._id;

    const staff2Res = await request(app).post('/api/auth/register').send({
      email: 'staff2@test.com',
      password: 'password123',
      role: 'staff',
    });
    expect(staff2Res.statusCode).toBe(201);
    unassignedStaffToken = staff2Res.body.token;

    // /api/auth/me verifies restored session
    const meRes = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${staffToken}`);
    expect(meRes.statusCode).toBe(200);
    expect(meRes.body.user.role).toBe('staff');

    // Staff cannot create events
    const forbiddenEvt = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${staffToken}`)
      .send({
        name: 'Blocked Event',
        startDate: '2026-12-10',
        endDate: '2026-12-11',
      });
    expect(forbiddenEvt.statusCode).toBe(403);
  });

  test('2. Events CRUD, archive, and restore', async () => {
    const createRes = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${orgToken}`)
      .send({
        name: 'Annual Summit',
        description: 'Main conference',
        startDate: '2026-12-15',
        endDate: '2026-12-16',
        venue: 'Main Center',
      });
    expect(createRes.statusCode).toBe(201);
    eventId = createRes.body._id;

    // Archive hides from default view
    const archRes = await request(app)
      .patch(`/api/events/${eventId}/archive`)
      .set('Authorization', `Bearer ${orgToken}`);
    expect(archRes.body.archived).toBe(true);

    const defaultList = await request(app)
      .get('/api/events')
      .set('Authorization', `Bearer ${orgToken}`);
    expect(defaultList.body).toHaveLength(0);

    const withArchived = await request(app)
      .get('/api/events?includeArchived=true')
      .set('Authorization', `Bearer ${orgToken}`);
    expect(withArchived.body).toHaveLength(1);

    // Restore brings it back
    const restoreRes = await request(app)
      .patch(`/api/events/${eventId}/archive`)
      .set('Authorization', `Bearer ${orgToken}`);
    expect(restoreRes.body.archived).toBe(false);
  });

  test('3 & 5. Sessions creation and staff assignment', async () => {
    const sesRes = await request(app)
      .post(`/api/sessions/${eventId}`)
      .set('Authorization', `Bearer ${orgToken}`)
      .send({
        title: 'Concurrency Workshop',
        startTime: new Date().toISOString(),
        durationMinutes: 90,
        location: 'Room A',
        capacity: 2,
      });
    expect(sesRes.statusCode).toBe(201);
    sessionId = sesRes.body._id;

    // Assign staff1
    const assignRes = await request(app)
      .post(`/api/sessions/${sessionId}/assign`)
      .set('Authorization', `Bearer ${orgToken}`)
      .send({ staffId });
    expect(assignRes.statusCode).toBe(201);

    // Staff1 sees their assigned session
    const mySessions = await request(app)
      .get('/api/sessions/my-assignments')
      .set('Authorization', `Bearer ${staffToken}`);
    expect(mySessions.statusCode).toBe(200);
    expect(mySessions.body).toHaveLength(1);
    expect(mySessions.body[0]._id).toBe(sessionId);

    // Organizer lists assignments
    const allAsgn = await request(app)
      .get('/api/sessions/assignments')
      .set('Authorization', `Bearer ${orgToken}`);
    expect(allAsgn.statusCode).toBe(200);
    expect(allAsgn.body).toHaveLength(1);
  });

  test('4 & 10. Atomic one-seat-left concurrency + capacity alerts lifecycle', async () => {
    // Fill seat 1 of 2
    const r1 = await request(app)
      .post(`/api/registrations/${sessionId}`)
      .set('Authorization', `Bearer ${staffToken}`)
      .send({ attendeeName: 'First User', attendeeEmail: 'first@test.com' });
    expect(r1.statusCode).toBe(201);
    regId = r1.body._id;

    // Unassigned staff2 must be rejected (403)
    const unassignedAttempt = await request(app)
      .post(`/api/registrations/${sessionId}`)
      .set('Authorization', `Bearer ${unassignedStaffToken}`)
      .send({ attendeeName: 'Blocked', attendeeEmail: 'blocked@test.com' });
    expect(unassignedAttempt.statusCode).toBe(403);

    // Concurrent race for the single remaining seat
    const [raceA, raceB] = await Promise.all([
      request(app)
        .post(`/api/registrations/${sessionId}`)
        .set('Authorization', `Bearer ${orgToken}`)
        .send({ attendeeName: 'Race A', attendeeEmail: 'racea@test.com' }),
      request(app)
        .post(`/api/registrations/${sessionId}`)
        .set('Authorization', `Bearer ${orgToken}`)
        .send({ attendeeName: 'Race B', attendeeEmail: 'raceb@test.com' }),
    ]);

    const codes = [raceA.statusCode, raceB.statusCode].sort();
    expect(codes).toEqual([201, 400]);

    const updatedSession = await Session.findById(sessionId);
    expect(updatedSession.activeSeats).toBe(2);

    // Capacity alert created when reaching 2/2
    const alertsRes1 = await request(app)
      .get('/api/alerts')
      .set('Authorization', `Bearer ${orgToken}`);
    expect(alertsRes1.body).toHaveLength(1);
    const alertId = alertsRes1.body[0]._id;

    // Organizer dismisses alert
    await request(app)
      .patch(`/api/alerts/${alertId}/dismiss`)
      .set('Authorization', `Bearer ${orgToken}`)
      .expect(200);

    const alertsAfterDismiss = await request(app)
      .get('/api/alerts')
      .set('Authorization', `Bearer ${orgToken}`);
    expect(alertsAfterDismiss.body).toHaveLength(0);

    // Illegal transition: reserved -> checkedin must be rejected
    const badCheckIn = await request(app)
      .patch(`/api/registrations/${regId}/status`)
      .set('Authorization', `Bearer ${staffToken}`)
      .send({ status: 'checkedin' });
    expect(badCheckIn.statusCode).toBe(400);

    // Valid transition: reserved -> confirmed -> checkedin
    await request(app)
      .patch(`/api/registrations/${regId}/status`)
      .set('Authorization', `Bearer ${staffToken}`)
      .send({ status: 'confirmed' })
      .expect(200);

    await request(app)
      .patch(`/api/registrations/${regId}/status`)
      .set('Authorization', `Bearer ${staffToken}`)
      .send({ status: 'checkedin' })
      .expect(200);

    // Cannot cancel after Checked In
    const badCancel = await request(app)
      .patch(`/api/registrations/${regId}/status`)
      .set('Authorization', `Bearer ${orgToken}`)
      .send({ status: 'cancelled' });
    expect(badCancel.statusCode).toBe(400);

    // Cancel the 2nd registration (frees seat -> activeSeats becomes 1)
    const winnerId = raceA.statusCode === 201 ? raceA.body._id : raceB.body._id;
    await request(app)
      .patch(`/api/registrations/${winnerId}/status`)
      .set('Authorization', `Bearer ${orgToken}`)
      .send({ status: 'cancelled' })
      .expect(200);

    const sesAfterCancel = await Session.findById(sessionId);
    expect(sesAfterCancel.activeSeats).toBe(1);

    // Fill back up to capacity (2/2) -> dismissed alert MUST reappear!
    const refillRes = await request(app)
      .post(`/api/registrations/${sessionId}`)
      .set('Authorization', `Bearer ${orgToken}`)
      .send({ attendeeName: 'Refill User', attendeeEmail: 'refill@test.com' });
    expect(refillRes.statusCode).toBe(201);

    const alertsReappeared = await request(app)
      .get('/api/alerts')
      .set('Authorization', `Bearer ${orgToken}`);
    expect(alertsReappeared.body).toHaveLength(1);
  });

  test('4b. Stale reservation auto-expiry frees seat', async () => {
    // Make the Refill User reservation older than 15 minutes
    const oldTime = new Date(Date.now() - 20 * 60 * 1000);
    await Registration.updateOne(
      { attendeeEmail: 'refill@test.com' },
      { $set: { reservedAt: oldTime } }
    );

    const expiredCount = await expireStaleReservations(15);
    expect(expiredCount).toBe(1);

    const ses = await Session.findById(sessionId);
    expect(ses.activeSeats).toBe(1);
  });

  test('6, 7, 8, 9. Search, CSV import/export, dashboard 14-day series, and immutable notes', async () => {
    // Add immutable note
    const noteRes = await request(app)
      .post(`/api/registrations/${regId}/notes`)
      .set('Authorization', `Bearer ${staffToken}`)
      .send({ note: 'Arrived early with badge' });
    expect(noteRes.statusCode).toBe(201);
    expect(noteRes.body.history.some((h) => h.note === 'Arrived early with badge')).toBe(true);

    // Increase session capacity to 5 for CSV import test
    await request(app)
      .patch(`/api/sessions/${sessionId}`)
      .set('Authorization', `Bearer ${orgToken}`)
      .send({ capacity: 5 })
      .expect(200);

    // CSV import with 1 valid, 1 duplicate, 1 invalid
    const csvPath = path.join(__dirname, 'temp-import.csv');
    fs.writeFileSync(
      csvPath,
      'attendeeName,attendeeEmail\nValid CSV,validcsv@test.com\nDup User,first@test.com\nMissing Email,\n'
    );

    const importRes = await request(app)
      .post(`/api/registrations/${sessionId}/import`)
      .set('Authorization', `Bearer ${orgToken}`)
      .attach('file', csvPath);
    fs.unlinkSync(csvPath);

    expect(importRes.statusCode).toBe(200);
    const statuses = importRes.body.report.map((r) => r.status);
    expect(statuses).toEqual(['created', 'duplicate', 'rejected']);

    // Server-side search with eventId filter
    const searchRes = await request(app)
      .get(`/api/registrations?eventId=${eventId}&query=validcsv`)
      .set('Authorization', `Bearer ${orgToken}`);
    expect(searchRes.statusCode).toBe(200);
    expect(searchRes.body.total).toBe(1);

    // CSV export
    const exportRes = await request(app)
      .get(`/api/registrations/${sessionId}/export`)
      .set('Authorization', `Bearer ${staffToken}`);
    expect(exportRes.statusCode).toBe(200);
    expect(exportRes.headers['content-type']).toContain('text/csv');

    // Dashboard summary includes 14-day check-in series & sessionBreakdown
    const dashRes = await request(app)
      .get('/api/dashboard/summary')
      .set('Authorization', `Bearer ${orgToken}`);
    expect(dashRes.statusCode).toBe(200);
    expect(dashRes.body.checkInsLast14Days).toHaveLength(14);
    expect(dashRes.body.sessionBreakdown).toHaveLength(1);
    expect(dashRes.body.checkedInToday).toBe(1);
    expect(dashRes.body.expiredLastWeek).toBe(1);
  });
});
