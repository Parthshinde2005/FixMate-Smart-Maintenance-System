# FixMate repository instructions

## Build and run

The repository has separate npm packages in `backend/` and `frontend/`; run package scripts from their respective directories.

### Backend

```powershell
cd backend
npm install
Copy-Item .env.example .env
npm run dev
```

- `npm start` runs the API with Node.js.
- `npm run dev` runs the API through nodemon.
- `npm run seed` creates local demo users and complaint data.
- The API listens on `http://localhost:5000`; `GET /api/health` is the readiness endpoint.
- `backend/.env` requires `MONGODB_URI` and `JWT_SECRET`. Cloudinary variables are optional unless complaint image uploads are needed.
- The seed script loads `backend/.env` directly and refuses production seeding unless explicitly forced.

### Frontend

```powershell
cd frontend
npm install
npm run dev
npm run build
npm run preview
```

- The Vite development server runs at `http://localhost:5173`.
- Vite proxies `/api` to `http://localhost:5000`.
- `VITE_API_URL` is optional locally; it defaults to `/api` through the service-layer Axios instance.

### Tests

Backend tests use Jest and Supertest against real MongoDB:

```powershell
cd backend
npm test
```

The suite uses `TEST_MONGODB_URI` when set and otherwise `mongodb://127.0.0.1:27099/fixmate_test`. The test setup clears users, complaints, activities, and counters before and after the run.

Run one test file:

```powershell
cd backend
npx jest tests/api.test.js --runInBand
```

Run one named test or test group:

```powershell
cd backend
npm test -- -t "Public registration"
```

There is currently no frontend test script or backend/frontend lint script.

## Architecture

FixMate is a MERN application with role-specific React pages and an Express REST API.

### Backend

- `server.js` loads `backend/.env`, validates required configuration, connects MongoDB, and starts the HTTP server.
- `app.js` is the Express app factory used by both `server.js` and Supertest. It configures Helmet, CORS, parsing, health/root routes, feature routers, and centralized error handling.
- Feature code follows `routes -> middleware/validators -> controllers -> Mongoose models`; routes mount under `/api/auth`, `/api/complaints`, `/api/admin`, and `/api/technician`.
- `protect` verifies the HttpOnly JWT cookie or bearer fallback and reloads the active user on every request. `authorize` supplies route-level role checks.
- Complaint workflow rules, roles, categories, priorities, statuses, and activity action names are centralized in `utils/constants.js`.
- `Complaint` status transitions are server-enforced. Ticket IDs use the `Counter` model and MongoDB atomic increment so concurrent complaint creation produces unique `FM-YYYY-XXXX` identifiers.
- Important actions should append an `Activity` record through `utils/logActivity.js`; the frontend consumes this record as the complaint audit timeline.
- Image uploads use Multer memory storage and are sent to Cloudinary only when configured. Text-only complaints remain supported without Cloudinary.
- API behavior and HTTP status conventions are described in `API_DOCUMENTATION.md`; detailed implementation notes are in `DEVELOPMENT_NOTES.md`.

### Frontend

- `src/App.jsx` defines public, resident, admin, technician, shared complaint-detail, and profile routes.
- `components/layout/ProtectedRoute.jsx` is both authenticated and role-gated; keep route authorization consistent with backend `authorize` checks.
- `context/AuthContext.jsx` owns the current user session and exposes login, registration, logout, profile refresh, and session-state updates.
- API modules live in `src/services/`; `api.js` creates the shared Axios client with credentials and optional bearer-token fallback.
- Pages are organized by role under `src/pages/{public,user,admin,technician,shared}`. Shared reusable UI lives under `src/components/common`, layout primitives under `src/components/layout`, and charts under `src/components/charts`.
- `constants/options.js` contains role home paths and UI option sets used across pages.

## Repository conventions

- Keep public registration as `user`; staff accounts must be created only through the admin API. Do not accept a client-supplied privilege role.
- Preserve tenant/ownership boundaries: residents see only their own complaints, technicians see only assigned complaints, and admin routes require `admin`.
- Validate requests with the matching module under `backend/validators/` and attach `handleValidation` in the route. Controllers should not duplicate basic validation already handled there.
- Use `utils/apiError.js` and the centralized `errorMiddleware.js` for expected API failures instead of returning ad hoc response shapes.
- Keep allowed complaint transitions and action names in `utils/constants.js`; status changes must log the previous and new status plus the responsible user.
- Deactivated users must remain blocked by the authentication middleware, even if they already hold a valid JWT.
- Preserve the two authentication mechanisms: the primary HttpOnly `fixmate_token` cookie and the bearer fallback used by API clients.
- On the frontend, make role-protected route changes in both `App.jsx` and the relevant backend routes/controllers. UI-only role checks are not authorization.
- When changing API responses or service calls, update the matching service module and `API_DOCUMENTATION.md` as needed.
- Do not commit `backend/.env`, frontend `.env`, credentials, Cloudinary secrets, or the existing local database credentials.
