# System Architecture

## Moving Pieces
1. **Browser Client (`event-management-frontend`)**
   - Built with React 18, Vite, Tailwind CSS, Recharts, React Router DOM, and Redux Toolkit + RTK Query.
   - Runs in the user's browser (deployed as a static SPA on Vercel with `vercel.json` SPA rewrites).
   - Stores JWT + user metadata in `localStorage` and synchronizes server state through RTK Query (`baseApi`) with cache tag invalidation.

2. **REST API & Background Scheduler (`event-management-backend`)**
   - Built with Node.js and Express (`src/app.js`, `server.js`).
   - Runs as a single persistent Node process (deployed on Render).
   - Enforces JWT authentication (`authMiddleware`), role-based access control (`roleMiddleware`), atomic seat reservations, CSV import/export (`multer`, `csv-parser`, `json2csv`), and a minute-level `node-cron` expiry job (`src/jobs/reservationExpiry.js`).

3. **Database (`MongoDB Atlas`)**
   - Managed MongoDB cluster storing `users`, `events`, `sessions`, `assignments`, `registrations`, and `alerts`.

## How They Communicate
- The frontend calls the backend over HTTPS/JSON (and `multipart/form-data` for CSV import) using `VITE_API_BASE_URL` with `Authorization: Bearer <token>`.
- `baseQueryWithReauth` in `src/services/api.js` clears local credentials and resets RTK Query cache automatically on `401 Unauthorized`.
- The backend communicates with MongoDB Atlas over Mongoose (`MONGO_URI`).

## Representative End-to-End Request Path: Reserving a Seat (`POST /api/registrations/:sessionId`)
1. User submits the Reserve Seat form on `RegistrationsPage.jsx`, triggering RTK Query `useCreateRegistrationMutation`.
2. `baseApi` attaches `Authorization: Bearer <token>` and sends `POST /api/registrations/:sessionId` with `{ attendeeName, attendeeEmail }`.
3. `authMiddleware` verifies the JWT signature and loads `req.user` (without `passwordHash`).
4. `registrationController.createRegistration` verifies email format, checks `Assignment` if `req.user.role === 'staff'`, and checks for an active duplicate registration for `(sessionId, attendeeEmail)`.
5. `Session.reserveSeat(sessionId)` runs an atomic MongoDB `findOneAndUpdate` matching `{ _id: sessionId, archived: false, $expr: { $lt: ['$activeSeats', '$capacity'] } }` and increments `activeSeats` by `1`. If `null` is returned, the server rejects with `400 Session at full capacity or unavailable`.
6. A `Registration` document is created with `status: 'reserved'` and an initial immutable `history` entry. If `save()` fails, `Session.releaseSeat(sessionId)` rolls back `activeSeats`.
7. `syncCapacityAlertForSession(sessionId)` checks whether `activeSeats >= capacity` and creates an active `Alert` if needed.
8. RTK Query receives `201 Created`, invalidates `Registration`, `Session`, `Dashboard`, and `Alert` cache tags, and refreshes the UI.

## What We Decided Not to Build
- All optional stretch features (QR badges, waitlists, speaker management, automated emails, multi-track conflict builder, public self-service page, sponsor booths, surveys, tiered ticketing) were deliberately excluded to keep focus on rock-solid execution of the 10 core requirements.
- WebSockets / Server-Sent Events were omitted in favor of RTK Query tag invalidation and standard HTTP polling/refetching, reducing operational complexity on free-tier hosts.
