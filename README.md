# FixMate – Smart Complaint & Maintenance Management System

FixMate is a full-stack **MERN** web application built for colleges, hostels, apartments, offices, and residential societies to centralize complaint reporting, technician dispatching, workflow tracking, and maintenance analytics.

---

## Table of Contents

- [Project Overview](#project-overview)
- [Problem Statement](#problem-statement)
- [Objectives](#objectives)
- [Key Features](#key-features)
- [User Roles & Workflow](#user-roles--workflow)
- [Technologies Used](#technologies-used)
- [Architecture Explanation](#architecture-explanation)
- [Folder Structure](#folder-structure)
- [Database Models](#database-models)
- [API Overview](#api-overview)
- [Installation & Environment Setup](#installation--environment-setup)
- [Running Locally](#running-locally)
- [Local Demo Accounts](#local-demo-accounts)
- [Testing](#testing)
- [Deployment Preparation (Vercel + Render + Atlas)](#deployment-preparation)
- [GitHub Preparation](#github-preparation)
- [Screenshots](#screenshots)
- [Known Limitations](#known-limitations)
- [Future Improvements](#future-improvements)

---

## Project Overview

FixMate replaces fragmented WhatsApp messages, paper registers, and untracked emails with a single role-based maintenance platform. Every complaint receives an atomic, human-readable ticket ID (`FM-2026-0001`), progresses through a strictly enforced lifecycle, and maintains a complete audit trail.

## Problem Statement

Residential campuses, hostels, and facilities often lack:
- A centralized place for residents to report and track issues.
- Visibility into technician workload and response times.
- Reliable audit history showing who changed what and when.
- Structured analytics to spot recurring category bottlenecks.

## Objectives

1. Provide distinct, secure portals for **Residents**, **Administrators**, and **Technicians**.
2. Enforce strict backend ownership and workflow transition validation.
3. Deliver real-time dashboards powered directly by MongoDB aggregation pipelines.
4. Support optional image attachments with Cloudinary without blocking complaint creation.
5. Maintain clean MVC architecture that is easy to test, deploy, and explain.

---

## Key Features

### Resident / User
- Dashboard with live summary cards (`Total`, `Pending`, `In Progress`, `Resolved`) and trend/status charts.
- Submit complaints with title, description, category, priority, location, and optional image upload.
- Auto-generated unique ticket IDs (`FM-YYYY-XXXX`).
- Search, filter (status & category), and paginate personal complaints.
- Track live workflow progress and complete activity history.
- Cancel eligible complaints (`Pending` / `Assigned`) and delete `Pending` / `Cancelled` tickets.
- Submit 1–5 star rating and comment after resolution.

### Administrator
- Analytics dashboard showing totals, pending, assigned, in-progress, resolved, total/active technicians, average resolution time, and technician workload.
- Interactive charts: status distribution, category breakdown, and 6-month trends.
- Manage all complaints: search, filter (status/category/priority), change priority, assign/reassign active technicians, advance workflow status, cancel/delete.
- Technician management: create technician accounts, view live workload & average rating, activate/deactivate staff.
- Resident management: view registered residents and inspect individual complaint histories.
- Reports & CSV Export: filter analytics by category and date range and export complaint records to RFC 4180 CSV (with formula-injection protection).

### Technician
- Personal workload dashboard with active jobs, completed count, and average resident rating.
- View assigned complaints with resident contact info and location.
- Start assigned work (`Assigned → In Progress`), post timestamped work notes, and resolve issues (`In Progress → Resolved`) with mandatory resolution notes.
- View completed work history.

---

## User Roles & Workflow

```
Pending → Assigned → In Progress → Resolved
   │          │            │
   └──────────┴────────────┴──→ Cancelled (role-restricted)
```

- **New complaints** always start as `Pending`.
- **Admin** assigns an active technician, automatically moving `Pending → Assigned`.
- **Assigned technician** starts work (`Assigned → In Progress`) and resolves with resolution notes (`In Progress → Resolved`).
- **Invalid transitions** (e.g., jumping straight from `Assigned` to `Resolved`) are rejected with HTTP `400`.
- **Public registration** always creates `user` (resident) accounts; only admins can create `technician` accounts.

---

## Technologies Used

| Layer | Technologies |
| --- | --- |
| **Frontend** | React 18, Vite 6, React Router DOM 6, Axios, Lucide React, Recharts, CSS3 |
| **Backend** | Node.js, Express.js, REST API, Mongoose 8 |
| **Database** | MongoDB (Local or MongoDB Atlas) |
| **Security** | JWT (HttpOnly cookies + Bearer fallback), bcryptjs, Helmet, CORS, express-validator, express-rate-limit |
| **Uploads & Logs** | Multer (memory storage + MIME/ext/size checks), Cloudinary (optional), Morgan, dotenv |
| **Testing** | Jest, Supertest |

---

## Architecture Explanation

- **Frontend (`frontend/`)**: SPA using Context API (`AuthContext`, `ToastContext`), protected role routes (`ProtectedRoute`), centralized Axios instance (`withCredentials: true`), reusable UI components, and responsive CSS variables design system.
- **Backend (`backend/`)**: Clean MVC separation:
  - `config/`: Database, Cloudinary, and environment variable validation.
  - `models/`: Mongoose schemas with validation, indexes, and safe `toJSON` transforms.
  - `validators/`: `express-validator` rules separated per domain.
  - `middleware/`: Auth verification, RBAC, Multer upload checks, validation collector, centralized error handler.
  - `controllers/`: Business logic, MongoDB aggregation queries, workflow enforcement.
  - `routes/`: Express routers mounted under `/api/*`.
  - `utils/`: Atomic ticket ID generator, JWT/cookie helper, CSV escaping, activity logger, constants.

See [DEVELOPMENT_NOTES.md](./DEVELOPMENT_NOTES.md) for deeper interview-ready explanations of key engineering decisions.

---

## Folder Structure

```text
FixMate/
├── backend/
│   ├── config/
│   │   ├── cloudinary.js
│   │   ├── db.js
│   │   └── env.js
│   ├── controllers/
│   │   ├── adminController.js
│   │   ├── authController.js
│   │   ├── complaintController.js
│   │   └── technicianController.js
│   ├── middleware/
│   │   ├── authMiddleware.js
│   │   ├── errorMiddleware.js
│   │   ├── roleMiddleware.js
│   │   ├── uploadMiddleware.js
│   │   └── validateMiddleware.js
│   ├── models/
│   │   ├── Activity.js
│   │   ├── Complaint.js
│   │   ├── Counter.js
│   │   └── User.js
│   ├── routes/
│   │   ├── adminRoutes.js
│   │   ├── authRoutes.js
│   │   ├── complaintRoutes.js
│   │   └── technicianRoutes.js
│   ├── seed/
│   │   └── seed.js
│   ├── tests/
│   │   └── api.test.js
│   ├── uploads/
│   │   └── .gitkeep
│   ├── utils/
│   │   ├── apiError.js
│   │   ├── constants.js
│   │   ├── csv.js
│   │   ├── generateTicketId.js
│   │   ├── logActivity.js
│   │   ├── queryHelpers.js
│   │   └── token.js
│   ├── validators/
│   │   ├── adminValidators.js
│   │   ├── authValidators.js
│   │   ├── complaintValidators.js
│   │   └── technicianValidators.js
│   ├── .env.example
│   ├── .gitignore
│   ├── app.js
│   ├── package.json
│   └── server.js
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── charts/
│   │   │   ├── common/
│   │   │   └── layout/
│   │   ├── constants/
│   │   ├── context/
│   │   ├── pages/
│   │   │   ├── admin/
│   │   │   ├── public/
│   │   │   ├── shared/
│   │   │   ├── technician/
│   │   │   └── user/
│   │   ├── services/
│   │   ├── styles/
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── .env.example
│   ├── index.html
│   ├── package.json
│   ├── vercel.json
│   └── vite.config.js
├── .gitignore
├── API_DOCUMENTATION.md
├── CODE0_USAGE_TEMPLATE.md
├── DEVELOPMENT_NOTES.md
└── README.md
```

---

## Database Models

- **User**: `name`, `email` (unique), `password` (`select: false`, bcrypt hashed), `role` (`user|admin|technician`), `phone`, `unit`, `specialization`, `isActive`, timestamps.
- **Complaint**: `ticketId` (unique), `title`, `description`, `category`, `priority`, `status`, `location`, `imageUrl`, `imagePublicId`, `createdBy` (ref `User`), `assignedTo` (ref `User`), `resolutionNotes`, `feedbackRating` (1–5), `feedbackComment`, `feedbackSubmittedAt`, `resolvedAt`, `cancelledAt`, timestamps.
- **Activity**: `complaintId` (ref `Complaint`), `updatedBy` (ref `User`), `action`, `oldStatus`, `newStatus`, `note`, `createdAt`.
- **Counter**: `_id` (e.g., `complaint_2026`), `seq` (atomic counter incremented via `findOneAndUpdate`).

---

## API Overview

Full request/response documentation is available in [API_DOCUMENTATION.md](./API_DOCUMENTATION.md).

- **Health**: `GET /api/health`
- **Auth**: `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me`, `PATCH /api/auth/me`
- **Complaints**: `GET /api/complaints/dashboard`, `POST /api/complaints`, `GET /api/complaints`, `GET /api/complaints/:id`, `GET /api/complaints/:id/history`, `PATCH /api/complaints/:id/cancel`, `DELETE /api/complaints/:id`, `POST /api/complaints/:id/feedback`
- **Admin**: `GET /api/admin/dashboard`, `GET /api/admin/complaints`, `PATCH /api/admin/complaints/:id/assign`, `PATCH /api/admin/complaints/:id/priority`, `PATCH /api/admin/complaints/:id/status`, `GET /api/admin/users`, `GET /api/admin/users/:id/complaints`, `GET /api/admin/technicians`, `POST /api/admin/technicians`, `PATCH /api/admin/technicians/:id/status`, `GET /api/admin/reports`, `GET /api/admin/reports/export`
- **Technician**: `GET /api/technician/dashboard`, `GET /api/technician/complaints`, `PATCH /api/technician/complaints/:id/status`, `POST /api/technician/complaints/:id/notes`

---

## Installation & Environment Setup

### Prerequisites
- Node.js 18+ (tested on Node v22)
- MongoDB local server **or** a MongoDB Atlas cluster URI
- (Optional) Cloudinary account for complaint image uploads

### 1. Install Dependencies

```bash
cd backend
npm install

cd ../frontend
npm install
```

### 2. Configure Environment Variables

Copy the example files:

```bash
# In backend/
copy .env.example .env

# In frontend/ (optional when using Vite proxy)
copy .env.example .env
```

Edit `backend/.env`:
- `MONGODB_URI`: e.g. `mongodb://127.0.0.1:27017/fixmate` or your MongoDB Atlas SRV URI.
- `JWT_SECRET`: a strong random secret (32+ characters).
- `CLIENT_URL`: `http://localhost:5173` (comma-separated for multiple allowed origins).
- `COOKIE_SAME_SITE`: `lax` locally (`none` if frontend & backend are deployed on different HTTPS origins).
- `CLOUDINARY_*`: optional; leave blank if you don't need image uploads locally.

---

## Running Locally

### Start MongoDB (if using local MongoDB service)
Ensure your MongoDB service or `mongod` instance is running on `127.0.0.1:27017`.

### Seed Demo Data (optional, local development only)
```bash
cd backend
npm run seed
```

### Start Backend Server
```bash
cd backend
npm run dev
# API runs on http://localhost:5000 (health check: http://localhost:5000/api/health)
```

### Start Frontend Dev Server
```bash
cd frontend
npm run dev
# App runs on http://localhost:5173
```

---

## Local Demo Accounts

> **Local development only** — created when you run `npm run seed` inside `backend/`. Never use these passwords in production.

| Role | Email | Default Local Password |
| --- | --- | --- |
| **Admin** | `admin@fixmate.local` | `Admin@1234` |
| **Technician** (Electrical) | `vikram.tech@fixmate.local` | `Tech@1234` |
| **Technician** (Plumbing) | `suresh.tech@fixmate.local` | `Tech@1234` |
| **Technician** (Internet/General) | `meera.tech@fixmate.local` | `Tech@1234` |
| **Resident** | `resident@fixmate.local` | `Resident@1234` |
| **Resident** | `priya@fixmate.local` | `Resident@1234` |
| **Resident** | `rohan@fixmate.local` | `Resident@1234` |

You can override seeded passwords with `SEED_ADMIN_PASSWORD`, `SEED_TECH_PASSWORD`, and `SEED_USER_PASSWORD`.

---

## Testing

The backend includes a Jest + Supertest integration test suite covering auth, RBAC, atomic concurrent ticket ID generation, complaint ownership, workflow transitions, technician isolation, feedback rules, dashboard aggregations, CSV export, and upload/error handling.

Make sure a MongoDB instance is reachable on `TEST_MONGODB_URI` (defaults to `mongodb://127.0.0.1:27099/fixmate_test`), then run:

```bash
cd backend
npm test
```

Frontend production build check:

```bash
cd frontend
npm run build
```

---

## Deployment Preparation

### Database: MongoDB Atlas
1. Create a free M0 cluster on MongoDB Atlas.
2. Create a database user and configure network access.
3. Copy the SRV connection string into Render's `MONGODB_URI` environment variable.

### Backend: Render
1. Create a new **Web Service** pointing to the `backend/` root directory.
2. Build Command: `npm install`
3. Start Command: `npm start`
4. Health Check Path: `/api/health`
5. Set environment variables:
   - `NODE_ENV=production`
   - `PORT=5000` (or let Render inject `PORT`)
   - `MONGODB_URI=<your-atlas-uri>`
   - `JWT_SECRET=<strong-random-32+-char-secret>`
   - `CLIENT_URL=https://<your-vercel-app>.vercel.app`
   - `COOKIE_SAME_SITE=none`
   - `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` (optional)

### Frontend: Vercel
1. Import the repository and set **Root Directory** to `frontend`.
2. Framework Preset: `Vite` (Build: `npm run build`, Output: `dist`).
3. `frontend/vercel.json` is already included to rewrite client-side routes to `index.html`.
4. Set environment variable:
   - `VITE_API_URL=https://<your-render-service>.onrender.com/api`

---

## GitHub Preparation

Target repository name: **`FixMate-MERN`**

Verify before committing:
- No `node_modules/`, `.env`, `dist/`, or secrets are tracked (`git status`).
- Suggested conventional commits:
  1. `chore: scaffold FixMate backend and frontend projects`
  2. `feat(backend): add Mongoose models, JWT auth, RBAC middleware, and ticket counter`
  3. `feat(api): implement complaint, admin, technician REST APIs and CSV export`
  4. `feat(frontend): add responsive design system, charts, and reusable components`
  5. `feat(pages): implement resident, admin, and technician dashboards`
  6. `test(backend): add Jest + Supertest end-to-end API suite`
  7. `docs: add README, API documentation, development notes, and Code0 template`

---

## Screenshots

> Add real screenshots after running the app locally with seeded demo data:
> - `docs/screenshots/landing.png` — Landing Page
> - `docs/screenshots/user-dashboard.png` — Resident Dashboard
> - `docs/screenshots/admin-dashboard.png` — Admin Analytics Dashboard
> - `docs/screenshots/technician-dashboard.png` — Technician Workspace
> - `docs/screenshots/complaint-details.png` — Ticket Workflow & Activity Timeline

---

## Known Limitations

- Image upload requires Cloudinary credentials; without them, complaints can still be created text-only, and attaching an image returns a clear `503` error.
- Email/SMS/push notifications on status changes are not included in this version.
- No forgot-password / email verification flow yet (requires SMTP/email service).
- Single-organization scope (no multi-tenant isolation per building/campus).

## Future Improvements

- Real-time status updates and live notifications via Socket.io.
- Email notifications (Nodemailer / Resend) on assignment and resolution.
- SLA escalation timers for overdue `Urgent` / `High` tickets.
- Automated frontend component & E2E tests (Vitest + Playwright).
- Multi-image attachments and before/after repair photo comparison.
