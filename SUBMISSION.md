# Event Registration System — Submission

## Links
- **GitHub Repository**: https://github.com/janhvisri/Event-Management-Project
- **Live Application URL**: https://event-management-project-hazel.vercel.app/login
- **Backend API URL**: https://event-management-project-1-o37j.onrender.com

## Demo Credentials
> Run `npm run seed` in `event-management-backend` to populate these accounts and sample data.

| Role | Email | Password |
|---|---|---|
| **Organizer** | `admin@example.com` | `admin123` |
| **Check-in Staff** | `staff@example.com` | `staff123` |

## Deployment Notes
- Free-tier hosting (such as Render) may sleep after periods of inactivity; the first API request after idle time can take 30–60 seconds to wake up.
- Configure `CORS_ORIGIN` on the backend to match the deployed frontend URL, and `VITE_API_BASE_URL` on the frontend to point to `<backend-url>/api`.
- All secrets (`MONGO_URI`, `JWT_SECRET`) are stored strictly in environment variables (never committed).

## Local Development
### Backend (`event-management-backend`)
```bash
cd event-management-backend
npm install
npm run seed
npm run dev
```

### Frontend (`event-management-frontend`)
```bash
cd event-management-frontend
npm install
npm run dev
```
