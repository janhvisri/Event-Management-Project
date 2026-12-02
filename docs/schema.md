# Database Schema & Data Model

## Collections & Fields (MongoDB / Mongoose)

### `users` (`src/models/User.js`)
- `_id`: ObjectId
- `email`: String (required, unique)
- `passwordHash`: String (required, bcrypt hash)
- `role`: String enum `['organizer', 'staff']` (default `'staff'`)
- `createdAt`, `updatedAt`: Date (timestamps)

### `events` (`src/models/Event.js`)
- `_id`: ObjectId
- `name`: String (required)
- `description`: String
- `startDate`: Date (required)
- `endDate`: Date (required)
- `venue`: String
- `archived`: Boolean (default `false`)
- `createdAt`, `updatedAt`: Date

### `sessions` (`src/models/Session.js`)
- `_id`: ObjectId
- `event`: ObjectId ref `Event` (required)
- `title`: String (required)
- `startTime`: Date (required)
- `durationMinutes`: Number (required)
- `location`: String
- `capacity`: Number (required, min `1`)
- `activeSeats`: Number (default `0`, min `0`)
- `archived`: Boolean (default `false`)
- `createdAt`, `updatedAt`: Date

### `assignments` (`src/models/Assignment.js`)
- `_id`: ObjectId
- `session`: ObjectId ref `Session` (required, indexed)
- `staff`: ObjectId ref `User` (required, indexed)
- `createdAt`, `updatedAt`: Date
- Unique compound index `{ session: 1, staff: 1 }` prevents duplicate staff assignments.

### `registrations` (`src/models/Registration.js`)
- `_id`: ObjectId
- `session`: ObjectId ref `Session` (required, indexed)
- `attendeeName`: String (required)
- `attendeeEmail`: String (required, lowercased, indexed)
- `status`: String enum `['reserved', 'confirmed', 'checkedin', 'expired', 'cancelled']` (default `'reserved'`, indexed)
- `reservedAt`: Date (default `Date.now`, indexed)
- `confirmedAt`, `checkedInAt`, `expiredAt`, `cancelledAt`: Date
- `history`: Array of embedded immutable subdocuments `{ changedBy (ref User), fromStatus, toStatus, note, at }`
- Compound indexes `{ session: 1, status: 1 }` and `{ session: 1, attendeeEmail: 1 }`.

### `alerts` (`src/models/Alert.js`)
- `_id`: ObjectId
- `session`: ObjectId ref `Session` (required, indexed)
- `type`: String enum `['capacity']` (default `'capacity'`)
- `activeCycle`: Boolean (default `true`, indexed)
- `dismissedBy`: ObjectId ref `User`
- `dismissedAt`: Date
- `createdAt`, `updatedAt`: Date

## Relationships
- **Event → Session**: One-to-many (`Session.event` references `Event._id`).
- **Session ↔ User (Staff)**: Many-to-many via the `assignments` join collection (`Assignment.session` + `Assignment.staff`).
- **Session → Registration**: One-to-many (`Registration.session` references `Session._id`).
- **Session → Alert**: One-to-many (`Alert.session` references `Session._id`).
- **Registration → History**: One-to-many embedded append-only array inside each `Registration` document.

## Database vs. Application Constraints
- **Database-level**: Unique email on `users`, unique `{ session, staff }` on `assignments`, enum values on `role`, `status`, `alert.type`, numeric `min` bounds on `capacity` and `activeSeats`, and atomic conditional `$expr: { $lt: ['$activeSeats', '$capacity'] }` inside `Session.reserveSeat`.
- **Application-level**: Registration state machine (`Reserved → Confirmed → Checked In`, `Cancelled` only from `Reserved`/`Confirmed`), `endDate >= startDate` event validation, shrinking `capacity` below `activeSeats` guard, CSV email validation, and staff-session authorization checks.

## Deliberate Denormalisation
- **`Session.activeSeats`**: Denormalised counter of `reserved + confirmed + checkedin` registrations stored directly on the `Session` document. This allows a single atomic MongoDB `findOneAndUpdate` to check and claim the last seat without multi-document transactions on standalone MongoDB setups.
- **`Registration.history` embedded array**: Embedded inside `Registration` rather than a separate `history_logs` collection so fetching registration details always returns the complete immutable timeline in one read.

## What Would Break First at 100x Data
1. **Unbounded `Session` fan-out in `GET /api/dashboard/summary` & `getAllSessions`**: At 100x sessions/events, `getAllSessions` firing parallel `GET /api/sessions/event/:eventId` requests from the browser and `dashboardController` loading all sessions into memory would slow down; a single paginated `GET /api/sessions` and MongoDB `$lookup` aggregations would be needed.
2. **Regex search in `GET /api/registrations`**: Unanchored case-insensitive regex queries (`new RegExp(query, 'i')`) on `attendeeName` and `attendeeEmail` cause collection scans at large scale; MongoDB text indexes or Atlas Search would be required.
3. **Single-node `node-cron` expiry loop**: Running `expireStaleReservations` sequentially in one Node process could lag under huge volumes of concurrent stale reservations; batching updates or moving to a dedicated worker queue would be needed.
