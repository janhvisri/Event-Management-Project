# Project Plan & Build Log

## How Work Was Split Into Sessions
1. **Session 1 — Backend Foundation & Core Models**: Scaffolded `event-management-backend`, Mongoose schemas (`User`, `Event`, `Session`, `Assignment`, `Registration`, `Alert`), JWT auth middleware, role middleware, and seed script.
2. **Session 2 — Concurrency & Core Controllers**: Fixed the race condition on last-seat reservations using atomic `Session.reserveSeat` / `Session.releaseSeat`, implemented CSV import/export, dashboard summary, alerts, and expiry job.
3. **Session 3 — Responsive Frontend UI (9+ Pages)**: Built the Vite + React + Tailwind + Recharts UI matching the purple/navy design language, separating Organizer and Staff experiences.
4. **Session 4 — Redux Toolkit + RTK Query Integration**: Replaced static mock data with Redux Toolkit (`configureStore`, `authSlice`, RTK Query API slices), wired role-based route protection, live global search, and error/loading states.
5. **Session 5 — Hardening, Automated Tests & Documentation**: Fixed backend lifecycle gaps (seat release on cancel/expire, `eventId` search filter, staff session assignment authorization, `/api/auth/me`, 14-day check-in analytics, capacity alert reappearance cycle), added Jest + Supertest integration tests, and wrote `docs/*` + `SUBMISSION.md`.

## Order Built & Why
- Built the **data model and atomic seat reservation** early because preventing overbooking under concurrency is the system's core invariant.
- Built the **frontend UI shell with static mock data first**, then swapped to **RTK Query** so layout, responsiveness, and role separation could be verified independently of backend quirks.
- Ran a **final end-to-end audit** to reconcile backend endpoints with every requirement in the brief and cover all 10 goals with automated tests.

## Estimated vs. Actual Effort
- **Backend + Concurrency + Tests**: Estimated ~5 hours; took ~5.5 hours (extra time spent diagnosing missing seat release paths, assignment queries, and `importCsv` brace syntax bug).
- **Frontend UI + Redux Toolkit Integration**: Estimated ~5 hours; took ~5.5 hours (splitting Organizer vs. Staff layouts, adding live deep-linking global search, and wiring all RTK Query cache tags).
- **Documentation & Deployment Prep**: Estimated ~2 hours; took ~1.5 hours.

## Scope Cuts & Trade-offs
- Excluded all 9 optional stretch features to ensure every rule in the 10 mandatory goals (atomic seat limits, strict state transitions, immutable history/notes, alert reappearance, server-side search/pagination, and RBAC) was implemented and tested thoroughly.
