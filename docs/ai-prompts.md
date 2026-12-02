# AI Prompts Log

## 1. Initial Backend Analysis & Scaffolding
- **Prompt**: *"just take this file and analyse everthing first...the very forst thing u dois to set up all the backend requirements and make all the folder and files whicxh are required for the 10features not of optional in mern technology and js"*
- **Outcome**: Generated the Express + Mongoose folder structure, models, auth/role middleware, routes, controllers, cron job, and seed script.
- **What we fixed afterwards**: Removed deprecated `useNewUrlParser` / `useUnifiedTopology` flags from `src/config/db.js` and fixed incompatible package versions (`json2csv@^5.0.7`, `mongodb-memory-server`) in `package.json`.

## 2. Fixing One-Seat-Left Concurrency
- **Prompt**: *"Ab tumhara code dekhkar honestly bata rahi hoon: abhi tumhara registration system one-seat-left concurrency test pass nahi karega... update Session.js and registrationController.js with atomic reserveSeat/releaseSeat"*
- **Outcome**: Added `activeSeats`, `Session.reserveSeat`, and `Session.releaseSeat` and updated `createRegistration` and `importCsv`.
- **Bad output & fix**: An edit inside `registrationController.js` (`importCsv`) left a stray closing brace `}` on line 180, causing a `SyntaxError` on server startup. Caught via `node --check` and fixed by wrapping the loop cleanly in `try / catch / finally` with temp-file cleanup (`fs.unlink`).

## 3. Responsive Frontend UI & Role Separation
- **Prompt**: *"Build a Fully Responsive Frontend UI for My Event Registration System... 9 Pages... then separate Organizer and Staff experiences with Staff-only Check-in and role-specific Profiles"*
- **Outcome**: Built all pages in React + Vite + Tailwind + Recharts with dark-purple/navy sidebar, responsive mobile drawer, and separate Organizer vs. Staff layouts.
- **What we fixed afterwards**: Replaced a misleading `Trash2` icon on the "Manage assignment" action with `Pencil` + separate `Trash2` remove action, and removed the demo accounts box from `LoginPage.jsx` so the UI stays clean.

## 4. Redux Toolkit + RTK Query Integration
- **Prompt**: *"Complete Backend–Frontend Integration Using Redux Toolkit... Do not modify backend files... Connect every page to existing backend APIs"*
- **Outcome**: Built `store.js`, `services/api.js`, `authSlice.js`, and RTK Query endpoint slices across all pages; replaced the static `readOnly` header input with `GlobalSearchBar.jsx` that deep-links to clicked items.

## 5. Production Readiness Audit & Final Backend/Test Fixes
- **Prompt**: *"is my prjectready to deloy fully to industry level or there is something lleft to do with it? ... ok u start fixing this gaps in m"*
- **Outcome**: Audited gaps and implemented `Session.releaseSeat` on cancellation/expiry, started `reservationExpiry.js` in `server.js`, secured `POST /api/auth/register` against public organizer creation, added `/api/auth/me`, assignment list/delete endpoints, registration notes, 14-day check-in analytics, capacity alert cycle reappearance, `vercel.json`, and an end-to-end Jest + Supertest integration suite.
