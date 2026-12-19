# FixMate — Smart Complaint & Maintenance Management System

FixMate is a full-stack **MERN** web application built to help colleges, hostels, apartments, offices, and residential societies manage maintenance complaints from submission to resolution in one centralized platform.

It provides dedicated, role-based portals for **Residents**, **Administrators**, and **Technicians**, enforces strict complaint workflow transitions on the backend, records a complete audit trail for every ticket, and surfaces live analytics powered directly by MongoDB aggregations.

> **Assessment Context:** Developed as a Software Developer Intern technical assessment project with a focus on clean architecture, secure authentication and authorization, real database integration, automated API testing, and clear documentation.

---

## Table of Contents

1. [Problem Statement & Solution](#problem-statement--solution)
2. [Key Features by Role](#key-features-by-role)
3. [Technology Stack](#technology-stack)
4. [System Architecture](#system-architecture)
5. [Project Folder Structure](#project-folder-structure)
6. [Database Models](#database-models)
7. [MongoDB Atlas Setup](#mongodb-atlas-setup)
8. [Environment Variables](#environment-variables)
9. [Installation & Running Locally](#installation--running-locally)
10. [Local Demo Accounts](#local-demo-accounts)
11. [API Endpoint Overview](#api-endpoint-overview)
12. [Testing & Build Verification](#testing--build-verification)
13. [Screenshots](#screenshots)
14. [Known Limitations](#known-limitations)
15. [Future Improvements](#future-improvements)
16. [AI-Assisted Development Experience](#ai-assisted-development-experience)

---

## Problem Statement & Solution

### Problem Statement
In many hostels, campuses, residential societies, and offices, maintenance requests are still reported through informal WhatsApp messages, phone calls, or paper logbooks. This leads to:
- Lost or duplicate complaints with no tracking ID.
- Poor visibility for residents into whether an issue has been assigned or fixed.
- Uneven technician workloads and missing accountability for status changes.
- No structured data to analyze recurring issues or average resolution times.

### Solution
FixMate centralizes the entire maintenance lifecycle:
- Every new complaint automatically receives a unique, human-readable ticket ID (`FM-YYYY-XXXX`) generated with an atomic MongoDB counter.
- Admins assign active technicians, manage priorities, monitor workloads, and export filtered CSV reports.
- Technicians view only their own assigned tickets, log progress notes, and resolve issues with mandatory resolution notes.
- Every action is validated against a server-side state machine and saved to an immutable activity timeline.

### Enforced Complaint Workflow

```text
Pending ──► Assigned ──► In Progress ──► Resolved
   │            │              │
   └────────────┴──────────────┴──► Cancelled (role-restricted)
```

- New complaints always start as `Pending`.
- Assigning a technician automatically transitions `Pending → Assigned`.
- Technicians can transition `Assigned → In Progress` and `In Progress → Resolved` (with resolution notes).
- Invalid transitions (such as skipping from `Assigned` directly to `Resolved`) are rejected with HTTP `400`.
- Residents can cancel `Pending` or `Assigned` tickets and submit feedback only after a complaint is `Resolved`.

---

## Key Features by Role

### Resident (`user`)
- **Personal Dashboard:** Live counts (`Total`, `Pending`, `In Progress`, `Resolved`), 6-month trend chart, status donut chart, and recent complaints.
- **Create Complaint:** Submit title, description, category (`Electrical`, `Plumbing`, `Internet / Wi-Fi`, `Cleaning`, `Furniture`, `Security`, `Other`), priority (`Low`, `Medium`, `High`, `Urgent`), location, and optional image attachment (Cloudinary).
- **My Complaints:** Search by ticket ID/title/description/location, filter by status and category, and paginate results.
- **Ticket Tracking & Actions:** View status tracker and full activity timeline, cancel eligible complaints (`Pending` / `Assigned`), delete `Pending` or `Cancelled` tickets, and submit a 1–5 star rating and comment after resolution.
- **Profile Management:** Update name, phone, and room/unit.

### Administrator (`admin`)
- **Analytics Dashboard:** Live totals (`Total`, `Pending`, `Assigned`, `In Progress`, `Resolved`, `Technicians`, `Active Technicians`, `Avg Resolution Hours`), monthly trends, status donut chart, category bar chart, and technician workload overview.
- **All Complaints Management:** Search, filter by status/category/priority, paginate, change priority, assign or reassign active technicians, advance workflow status, cancel, or delete tickets.
- **Technician Management:** Create technician accounts (public signup cannot create staff), search technicians, view live active/resolved workload and average rating, and activate/deactivate accounts.
- **Resident Management:** Browse registered residents, view complaint counts per user, and inspect any resident's complaint history.
- **Reports & CSV Export:** Filter analytics by category and date range, review technician performance, and download filtered records as CSV (protected against spreadsheet formula injection).

### Technician (`technician`)
- **Technician Dashboard:** Personal active workload, in-progress count, resolved jobs, average resident rating, monthly trend chart, and status breakdown.
- **Assigned Jobs:** Strictly scoped list of tickets assigned to the logged-in technician, including resident contact details and location.
- **Work Execution:** Start work (`Assigned → In Progress`), add timestamped work notes, and mark tickets `Resolved` with required resolution notes.
- **Work History:** Dedicated view of completed tickets and resident ratings.

---

## Technology Stack

| Layer | Technologies |
| --- | --- |
| **Frontend** | React 18, Vite 6, React Router DOM 6, Axios, Lucide React, Recharts, CSS3 (custom design tokens) |
| **Backend** | Node.js, Express 4 (REST API), Mongoose 8 |
| **Database** | MongoDB (compatible with MongoDB Atlas and local MongoDB) |
| **Auth & Security** | JWT (`jsonwebtoken`), `bcryptjs`, `cookie-parser`, `helmet`, `cors`, `express-validator`, `express-rate-limit` |
| **Uploads & Tooling** | Multer (memory storage + MIME/extension/5 MB validation), Cloudinary (optional), `dotenv`, `morgan`, `nodemon` |
| **Testing** | Jest 29, Supertest 7 |

---

## System Architecture

```text
┌──────────────────────────────┐
│     React + Vite Frontend    │
│   (Context API, Recharts,    │
│   ProtectedRole Routes)      │
└──────────────┬───────────────┘
               │ Axios (withCredentials: true,
               │ /api Vite proxy in local dev)
               ▼
┌──────────────────────────────┐
│   Express REST API Backend   │
│  Helmet · CORS · Rate Limit  │
│  Auth · RBAC · Validators    │
│  Multer · Error Handler      │
└──────┬───────────────┬───────┘
       │               │
       │ Mongoose 8    │ Optional upload_stream
       ▼               ▼
┌──────────────┐ ┌─────────────┐
│   MongoDB    │ │ Cloudinary  │
│ Atlas/Local  │ │  (Images)   │
└──────────────┘ └─────────────┘
```

### Key Architectural Decisions
- **MVC Backend Separation:** Clear separation between `config/`, `models/`, `validators/`, `middleware/`, `controllers/`, `routes/`, and `utils/`.
- **Atomic Ticket IDs:** Uses a `Counter` collection with `findOneAndUpdate(..., { $inc: { seq: 1 } }, { new: true, upsert: true })` so concurrent requests never produce duplicate ticket numbers.
- **Secure Session Handling:** Issues an `HttpOnly`, `SameSite` JWT cookie (`fixmate_token`) as primary auth and supports `Authorization: Bearer <token>` as a fallback for API clients and automated tests. The auth middleware reloads the user from MongoDB on every request so deactivated accounts are blocked immediately.
- **CSRF Protection:** CORS restricts browser origins, and unsafe methods validate `Origin`/`Referer` against configured `CLIENT_URL` values; cookie-authenticated unsafe requests without either header are rejected.
- **Strict Ownership & RBAC:** Public registration always sets `role: 'user'` server-side; residents only access their own tickets, technicians only access their assigned tickets, and `/api/admin/*` requires the `admin` role.
- **Optional Image Storage:** Multer validates uploads in memory (`JPG`, `PNG`, `WEBP`, max 5 MB) and streams them to Cloudinary when configured. Text-only complaints work even when Cloudinary credentials are omitted; attaching an image without configuration returns a clear `503` response.

For deeper explanations useful in technical interviews, see [DEVELOPMENT_NOTES.md](./DEVELOPMENT_NOTES.md).

---

## Project Folder Structure

```text
FixMate/
├── backend/
│   ├── config/
│   │   ├── cloudinary.js          # Optional Cloudinary setup & stream uploader
│   │   ├── db.js                  # Mongoose connect/disconnect helpers
│   │   └── env.js                 # Fail-fast env var validation
│   ├── controllers/
│   │   ├── adminController.js
│   │   ├── authController.js
│   │   ├── complaintController.js
│   │   └── technicianController.js
│   ├── middleware/
│   │   ├── authMiddleware.js      # JWT verification + active user check
│   │   ├── errorMiddleware.js     # 404 & centralized error handler
│   │   ├── roleMiddleware.js      # Role-based access control
│   │   ├── uploadMiddleware.js    # Multer memory storage & file checks
│   │   └── validateMiddleware.js  # express-validator error formatter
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
│   │   └── seed.js                # Local demo data generator
│   ├── tests/
│   │   └── api.test.js            # 38 Jest + Supertest integration tests
│   ├── uploads/
│   │   └── .gitkeep
│   ├── utils/
│   │   ├── apiError.js
│   │   ├── constants.js           # Roles, enums, allowed transitions
│   │   ├── csv.js                 # Safe CSV formatting (formula guard)
│   │   ├── generateTicketId.js    # Atomic FM-YYYY-XXXX generator
│   │   ├── logActivity.js
│   │   ├── queryHelpers.js        # Search, filter, pagination, trend series
│   │   └── token.js               # JWT sign & cookie helpers
│   ├── validators/
│   │   ├── adminValidators.js
│   │   ├── authValidators.js
│   │   ├── complaintValidators.js
│   │   └── technicianValidators.js
│   ├── .env.example
│   ├── .gitignore
│   ├── app.js                     # Express app factory (exported for tests)
│   ├── package.json
│   └── server.js                  # Entry point & graceful shutdown
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── charts/            # Recharts visualizations
│   │   │   ├── common/            # Tables, modals, badges, states, timeline
│   │   │   └── layout/            # Sidebar, Navbar, DashboardLayout, ProtectedRoute
│   │   ├── constants/
│   │   │   └── options.js
│   │   ├── context/
│   │   │   ├── AuthContext.jsx
│   │   │   └── ToastContext.jsx
│   │   ├── pages/
│   │   │   ├── admin/             # Dashboard, Complaints, Technicians, Users, Reports
│   │   │   ├── public/            # Landing, Login, Register, 404
│   │   │   ├── shared/            # ComplaintDetails, Profile
│   │   │   ├── technician/        # Dashboard, Assigned Jobs / Work History
│   │   │   └── user/              # Dashboard, CreateComplaint, MyComplaints
│   │   ├── services/              # Axios API service modules
│   │   ├── styles/                # variables.css, global.css
│   │   ├── App.jsx                # Client-side route definitions
│   │   └── main.jsx
│   ├── .env.example
│   ├── index.html
│   ├── package.json
│   ├── vercel.json                # SPA rewrite config for Vercel
│   └── vite.config.js             # Local dev proxy (/api -> localhost:5000)
├── .gitignore
├── API_DOCUMENTATION.md
├── CODE0_USAGE_TEMPLATE.md
├── DEVELOPMENT_NOTES.md
└── README.md
```

---

## Database Models

| Model | Key Fields | Notes |
| --- | --- | --- |
| **User** | `name`, `email`, `password`, `role`, `phone`, `unit`, `specialization`, `isActive`, timestamps | Unique lowercase email; password excluded via `select: false` & `toJSON`; bcrypt hashed in `pre('save')`. |
| **Complaint** | `ticketId`, `title`, `description`, `category`, `priority`, `status`, `location`, `imageUrl`, `imagePublicId`, `createdBy`, `assignedTo`, `resolutionNotes`, `feedbackRating`, `feedbackComment`, `feedbackSubmittedAt`, `resolvedAt`, `cancelledAt`, timestamps | Unique `ticketId`; compound & text indexes; `imagePublicId` stripped from JSON responses. |
| **Activity** | `complaintId`, `updatedBy`, `action`, `oldStatus`, `newStatus`, `note`, `createdAt` | Immutable audit trail (no `updatedAt`). |
| **Counter** | `_id` (e.g., `complaint_2026`), `seq` | Atomic sequence counter for concurrent ticket generation. |

---

## MongoDB Atlas Setup

1. Create a free account at [MongoDB Atlas](https://www.mongodb.com/atlas) and deploy a free **M0** cluster.
2. Under **Database Access**, create a database user with **Password** authentication and **Read and write to any database** permission. Use a strong password.
3. Under **Network Access**, click **Add IP Address** and add your **current IP address** (avoid leaving `0.0.0.0/0` enabled permanently for development).
4. Under **Database**, click **Connect → Drivers (Node.js)** and copy the SRV connection string.
5. Replace `<username>` and `<password>` with your database user credentials (URL-encode special characters such as `@`, `#`, `:`, `/`), and add `/fixmate` before the `?` query string:

```env
MONGODB_URI=mongodb+srv://<username>:<url_encoded_password>@<cluster-host>/fixmate?retryWrites=true&w=majority
```

> **Security Tip:** Never commit `backend/.env` or share your real connection string or password. Both root `.gitignore` and `backend/.gitignore` exclude `.env` files.

---

## Environment Variables

Copy the template files before running the application:

- **Backend:** copy `backend/.env.example` to `backend/.env`
- **Frontend (optional in local dev):** copy `frontend/.env.example` to `frontend/.env`

### `backend/.env` (placeholders only)

```env
NODE_ENV=development
PORT=5000

# Local MongoDB or MongoDB Atlas connection string
MONGODB_URI=mongodb+srv://<username>:<password>@<cluster-host>/fixmate?retryWrites=true&w=majority

# Strong random secret (32+ characters recommended; required length >= 32 in production)
JWT_SECRET=<replace_with_a_strong_random_secret_at_least_32_chars>
JWT_EXPIRES_IN=7d

# Allowed frontend origin(s) for CORS (comma-separated for multiple)
CLIENT_URL=http://localhost:5173

# Cookie SameSite policy (lax for local dev; none for cross-origin HTTPS production)
COOKIE_SAME_SITE=lax

# Optional: Cloudinary credentials for complaint image uploads
CLOUDINARY_CLOUD_NAME=
CLOUDINARY_API_KEY=
CLOUDINARY_API_SECRET=
CLOUDINARY_FOLDER=fixmate/complaints
```

Generate a secure `JWT_SECRET` locally with Node.js:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

> `backend/server.js` and `backend/seed/seed.js` load `backend/.env` explicitly using `path.resolve(__dirname, ...)`, so dotenv works correctly whether commands are run from `backend/` or from the project root.

### `frontend/.env` (optional locally)

```env
# Used by Axios. In local dev, Vite also proxies /api to http://localhost:5000
VITE_API_URL=http://localhost:5000/api
```

---

## Installation & Running Locally

### Prerequisites
- **Node.js** 18+ and **npm**
- A running **MongoDB Atlas** cluster or **local MongoDB** instance

### 1. Install Dependencies

```bash
# Backend
cd backend
npm install

# Frontend (from project root)
cd ../frontend
npm install
```

### 2. Configure Backend Environment

```powershell
# Windows PowerShell (from project root)
Copy-Item backend\.env.example backend\.env
```

```bash
# macOS / Linux (from project root)
cp backend/.env.example backend/.env
```

Open `backend/.env` and set your real `MONGODB_URI` and a strong `JWT_SECRET`.

### 3. Seed Demo Data (Optional, Local Development Only)

The seed script refuses to run when `NODE_ENV=production` unless `--force` is passed.

```bash
cd backend
npm run seed
```

This creates 1 Admin, 3 Technicians, 3 Residents, 12 sample complaints across multiple statuses/categories, 41 activity records, and updates the `Counter` collection.

### 4. Start the Backend Server

```bash
cd backend
npm run dev
```

- API URL: `http://localhost:5000`
- Health Check: `http://localhost:5000/api/health` (returns `"status": "ok"` and `"database": "connected"` when MongoDB is connected)

### 5. Start the Frontend Server

Open a second terminal:

```bash
cd frontend
npm run dev
```

- App URL: `http://localhost:5173`

---

## Local Demo Accounts

Available after running `npm run seed` in `backend/`. **For local development only — never use these defaults in production.**

| Role | Email | Default Password |
| --- | --- | --- |
| **Admin** | `admin@fixmate.local` | `Admin@1234` |
| **Technician** (Electrical) | `vikram.tech@fixmate.local` | `Tech@1234` |
| **Technician** (Plumbing) | `suresh.tech@fixmate.local` | `Tech@1234` |
| **Technician** (Internet/General) | `meera.tech@fixmate.local` | `Tech@1234` |
| **Resident** | `resident@fixmate.local` | `Resident@1234` |
| **Resident** | `priya@fixmate.local` | `Resident@1234` |
| **Resident** | `rohan@fixmate.local` | `Resident@1234` |

You can override seeded passwords via `SEED_ADMIN_PASSWORD`, `SEED_TECH_PASSWORD`, and `SEED_USER_PASSWORD`.

---

## API Endpoint Overview

Complete request/response examples are documented in [API_DOCUMENTATION.md](./API_DOCUMENTATION.md).

### System
| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `GET` | `/` | Public | API metadata & version info |
| `GET` | `/api/health` | Public | Database connectivity, uptime & Cloudinary status |

### Authentication (`/api/auth`)
| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `POST` | `/api/auth/register` | Public (rate-limited) | Register a resident (`role` is always `'user'`) |
| `POST` | `/api/auth/login` | Public (rate-limited) | Authenticate & set HttpOnly JWT cookie + return token |
| `POST` | `/api/auth/logout` | Public | Clear authentication cookie |
| `GET` | `/api/auth/me` | Authenticated | Fetch current user profile |
| `PATCH` | `/api/auth/me` | Authenticated | Update safe profile fields (`name`, `phone`, `unit`) |

### Complaints (`/api/complaints`)
| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `GET` | `/api/complaints/dashboard` | Resident | User summary counts, charts & recent complaints |
| `POST` | `/api/complaints` | Resident | Create complaint (optional `image` upload via Multer/Cloudinary) |
| `GET` | `/api/complaints` | Authenticated | List complaints scoped to current user role |
| `GET` | `/api/complaints/:id` | Owner / Assigned Tech / Admin | Get complaint details and activity history |
| `GET` | `/api/complaints/:id/history` | Owner / Assigned Tech / Admin | Get complaint audit timeline |
| `PATCH` | `/api/complaints/:id/cancel` | Owner / Admin | Cancel eligible complaint |
| `DELETE` | `/api/complaints/:id` | Owner / Admin | Delete eligible complaint and related activities |
| `POST` | `/api/complaints/:id/feedback` | Creator (Resident) | Submit 1–5 rating & comment after `Resolved` |

### Admin (`/api/admin`) — all routes require `admin` role
| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/api/admin/dashboard` | Live totals, resolution time, charts, recent tickets & tech workload |
| `GET` | `/api/admin/complaints` | Search, filter, sort & paginate all complaints |
| `PATCH` | `/api/admin/complaints/:id/assign` | Assign or reassign an active technician |
| `PATCH` | `/api/admin/complaints/:id/priority` | Update complaint priority |
| `PATCH` | `/api/admin/complaints/:id/status` | Update status following allowed transitions |
| `GET` | `/api/admin/users` | Paginated resident list with complaint counts |
| `GET` | `/api/admin/users/:id/complaints` | View complaint history for a specific resident |
| `GET` | `/api/admin/technicians` | List technicians with live workload & average rating |
| `POST` | `/api/admin/technicians` | Create a new technician account |
| `PATCH` | `/api/admin/technicians/:id/status` | Activate or deactivate a technician |
| `GET` | `/api/admin/reports` | Filtered statistics & technician performance |
| `GET` | `/api/admin/reports/export` | Export filtered complaints as CSV |

### Technician (`/api/technician`) — all routes require `technician` role
| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/api/technician/dashboard` | Personal workload, ratings, charts & active jobs |
| `GET` | `/api/technician/complaints` | List complaints assigned to the logged-in technician |
| `PATCH` | `/api/technician/complaints/:id/status` | Move own assigned ticket (`In Progress` or `Resolved`) |
| `POST` | `/api/technician/complaints/:id/notes` | Append a work note to own assigned ticket |

---

## Testing & Build Verification

### Backend Automated API Tests
Run the Jest + Supertest integration suite (`backend/tests/api.test.js`). It defaults to `TEST_MONGODB_URI` or `mongodb://127.0.0.1:27099/fixmate_test`.

```bash
cd backend
npm test
```

**Latest audit result:** **38 / 38 automated backend API tests passed** (1 Jest suite, run against MongoDB), verifying:
- Health check, registration, role-injection blocking, duplicate email rejection (`409`), login/logout, invalid input (`400`), and unauthenticated blocking (`401`).
- RBAC enforcement (`403`) and admin technician creation.
- Complaint creation, concurrent atomic ticket ID uniqueness, ownership isolation, and admin global visibility.
- Technician cross-assignment blocking (`403`), workflow state transition validation, mandatory resolution notes, activity log recording, and feedback rules (blocked before resolution, allowed once after, duplicate `409`).
- Unconfigured Cloudinary upload error (`503`), unsafe file type rejection (`400`), invalid ObjectId (`400`), and missing resource (`404`).
- Real MongoDB-backed dashboard aggregations for Resident, Admin, and Technician, category-filtered admin reports and technician performance, plus CSV export.

### Demo Seed Verification
Running `node seed/seed.js` against a temporary local MongoDB 8.2 instance completed without errors and seeded 1 Admin, 3 Technicians, 3 Residents, 12 Complaints, and 41 Activity entries.

### Frontend Production Build
```bash
cd frontend
npm run build
```

**Latest audit result:** **Build succeeded** — Vite transformed `2102` modules and produced `dist/index.html`, `dist/assets/index-*.css` (`26.40 kB`), and `dist/assets/index-*.js` (`785.65 kB`, gzip `222.61 kB`). Vite prints a non-blocking chunk-size warning because the single JS bundle exceeds 500 kB (see [Known Limitations](#known-limitations)).

---

## Screenshots

### Login Page

![Login Page](ss/login.png.png)

### Resident Dashboard

![Resident Dashboard](ss/user-dashboard.png.png)

### Admin Dashboard

![Admin Dashboard](ss/Admin.png.png)

### Technician Dashboard

![Technician Dashboard](ss/technician-dashboard.png.png)

### Create Complaint

![Create Complaint](ss/complaint.png.png)

---

## Known Limitations

- **Frontend bundle-size warning:** `vite build` emits a warning that the main JavaScript bundle (`~785.65 kB` minified / `~222.61 kB` gzipped) exceeds 500 kB, largely due to Recharts and icons being bundled in one chunk without route-level code splitting or manual chunking.
- **Image uploads require Cloudinary:** Without `CLOUDINARY_*` environment variables in `backend/.env`, complaint creation works without images, while attaching an image intentionally returns HTTP `503`.
- **No automated frontend / E2E tests yet:** Automated tests currently cover backend REST APIs via Jest + Supertest; UI clicking flows and live Cloudinary uploads have not been automated.
- **No live deployment links yet:** Deployment config files (`frontend/vercel.json`) are prepared, but the app has not been deployed publicly.
- **No notifications or password reset:** Email/SMS/real-time push notifications and forgot-password/email verification flows are not implemented.
- **Single-organization scope:** Designed for one facility/campus rather than multi-tenant isolated organizations.
- **Code0 activity evidence is partial:** Three genuine activities are now recorded. Exact prompt and suggestion transcripts for the first two activities were not retained; the third activity is summarized from its actual request and test results.

---

## Future Improvements

- Add route-level code splitting (`React.lazy` / `Suspense`) and `manualChunks` in `frontend/vite.config.js` to resolve the 500 kB bundle warning.
- Add real-time complaint status updates using Socket.io.
- Add email notifications (assignment, resolution, feedback reminders) and password-reset flows.
- Add SLA timers and escalation alerts for overdue `High` / `Urgent` tickets.
- Add frontend component and end-to-end tests with Vitest and Playwright.
- Upgrade `multer` from `1.x` to `2.x` and `recharts` from `2.x` to `3.x` after compatibility testing.

---

## AI-Assisted Development Experience

- **Actual Tool Used:** **Google Antigravity** (AI coding assistant in the IDE) was used to:
  - Scaffold the `backend/` and `frontend/` project structure based on MERN best practices.
  - Implement Mongoose models, Express middleware/validators, REST controllers, atomic ticket ID generation, CSV export, and React dashboard pages.
  - Create and execute the Jest + Supertest integration suite and Vite production build verification (38 backend tests currently pass).
  - Diagnose and fix dotenv path loading in `backend/server.js` and `backend/seed/seed.js` so `backend/.env` loads reliably regardless of working directory.
  - Draft and review project documentation (`README.md`, `API_DOCUMENTATION.md`, `DEVELOPMENT_NOTES.md`).
- **Code0 VS Code Extension:** Three genuine activities are recorded. The exact prompts and suggestion transcripts for the first two were not retained; the third entry summarizes the actual request and work completed in this review:

  | Activity | Prompt / suggestion record | Independent verification and outcome |
  | --- | --- | --- |
  | Architecture analysis | Exact prompt and Code0 response not retained. | Architecture is described in this README, [DEVELOPMENT_NOTES.md](./DEVELOPMENT_NOTES.md), and [API_DOCUMENTATION.md](./API_DOCUMENTATION.md). Those documents verify the architecture description, not Code0 authorship. |
  | Security audit and remediation | Exact prompt and Code0 response not retained. | Security changes are present in `backend/app.js`, `backend/config/env.js`, and `backend/utils/token.js`; the current backend suite passes 38/38 tests. The owner identifies this as a Code0 activity. |
  | API testing and validation review | Prompt summary: review Jest/Supertest coverage, identify gaps, add a meaningful regression test, and run focused plus full backend tests. Suggestion: cover the untested category-filtered admin report aggregates. | Added a test for report summary counts, category breakdown, and technician performance. `npx jest tests/api.test.js --runInBand` and `npm test` both passed 38/38. |

  The first two records remain summaries because their original prompts and suggestions were not retained. See [CODE0_USAGE_TEMPLATE.md](./CODE0_USAGE_TEMPLATE.md) for the activity log.
