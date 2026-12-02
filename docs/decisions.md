# Architecture & Engineering Decisions

## Decision 1: Atomic `activeSeats` Counter on `Session` Instead of `countDocuments` Check
- **Chose**: Storing `activeSeats` on `Session` and reserving seats with an atomic `Session.findOneAndUpdate({ _id, archived: false, $expr: { $lt: ['$activeSeats', '$capacity'] } }, { $inc: { activeSeats: 1 } })`.
- **Rejected**: Running `Registration.countDocuments(...)` followed by `registration.save()`.
- **Why**: Under concurrent requests for the final remaining seat, separate read-then-write operations pass the capacity check simultaneously and oversell the room. The atomic conditional `$inc` guarantees at most one winner in MongoDB without requiring replica-set multi-document transactions.

## Decision 2: RTK Query (`baseApi`) Over Manual `fetch` + Separate Entity Slices
- **Chose**: Redux Toolkit with a unified `baseApi` (`createApi`) injecting endpoint modules per domain (`eventsAPI`, `sessionsAPI`, `registrationsAPI`, `staffAPI`, `dashboardAPI`, `alertsAPI`), alongside a minimal `authSlice` for JWT/session state.
- **Rejected**: Writing separate `createAsyncThunk` + `loading/error/items` boilerplate in 7 slices.
- **Why**: RTK Query handles request deduplication, caching, loading/fetching states, and automatic cache invalidation across dependent views (e.g., cancelling a registration invalidates `Registration`, `Session`, `Dashboard`, and `Alert` automatically).

## Decision 3: `activeCycle` Flag on `Alert` for Alert Reappearance
- **Chose**: Modeling capacity alerts with `activeCycle: Boolean` plus `dismissedAt` / `dismissedBy`.
- **Rejected**: Deleting dismissed alert documents or keeping only `dismissedAt: null` checks.
- **Why**: Goal 10 requires an organizer to dismiss an alert while a session stays full, yet have the alert **return** if a cancellation or expiry frees a seat and the session later refills to capacity. Ending `activeCycle` when seats drop below capacity preserves the dismissal audit trail while triggering a fresh alert on the next refill.

## Decision 4: Strict Registration State Machine & Server-Side Staff Assignment Checks
- **Chose**: Explicit transition map `reserved -> [confirmed, cancelled]`, `confirmed -> [checkedin, cancelled]`, rejecting jumps like `reserved -> checkedin` or post-check-in cancellations, combined with `Assignment.exists()` checks on all staff registration mutations.
- **Rejected**: Allowing arbitrary status updates or relying on UI button hiding.
- **Why**: Goal 1 and Goal 4 explicitly require server-side enforcement with explanatory error messages.

## Decision 5 (Reversed Decision): Replacing Initial Client-Side Role-Probe & Mock Data Shortcuts With Real `/api/auth/me` and Dedicated Assignment Endpoints
- **Initial choice**: Initially kept backend untouched during the first frontend integration pass, decoding the JWT client-side and probing organizer-only `GET /api/users` (`200` vs `403`) to infer user role, while tracking recent staff assignments in `staffSlice`.
- **Why we reversed it**: Probing `GET /api/users` as a non-organizer generated expected `403` network errors on every staff login/refresh, and staff couldn't see assigned sessions that had zero registrations yet. We added `GET /api/auth/me`, returned `{ token, user }` from login/register, added `GET /api/sessions/my-assignments`, `GET /api/sessions/assignments`, and `DELETE /api/sessions/:sessionId/assign/:staffId`, and removed the temporary `staffSlice` workaround.
