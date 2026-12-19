# FixMate API Documentation

Base URL (local): `http://localhost:5000/api`

All responses return JSON with a consistent shape:

```json
{
  "success": true,
  "message": "Optional status message",
  "data": {}
}
```

Authentication uses an **HttpOnly cookie** (`fixmate_token`) set on login/registration, and also accepts an `Authorization: Bearer <token>` header fallback for API clients.

For browser requests, CORS permits only configured `CLIENT_URL` origins. Unsafe methods (`POST`, `PUT`, `PATCH`, and `DELETE`) validate the `Origin` or `Referer` against that allowlist; cookie-authenticated unsafe requests with neither header are rejected. Production cookies are `Secure` and default to `SameSite=Lax`; cross-site deployments must explicitly configure `COOKIE_SAME_SITE=none` over HTTPS.

---

## Health

### `GET /api/health`
Public health-check endpoint for uptime monitors and Render.

**Response `200` (healthy) / `503` (DB disconnected)**
```json
{
  "success": true,
  "service": "FixMate API",
  "status": "ok",
  "database": "connected",
  "cloudinaryConfigured": false,
  "uptimeSeconds": 124,
  "timestamp": "2026-12-19T14:00:00.000Z"
}
```

---

## Authentication (`/api/auth`)

### `POST /api/auth/register`
Public resident registration. Always assigns `role: "user"` server-side (ignores any `role` field in the request body).

**Body:**
```json
{
  "name": "Aarav Verma",
  "email": "aarav@example.com",
  "password": "Password123",
  "confirmPassword": "Password123",
  "phone": "+91 98765 12345",
  "unit": "Block A - Room 204"
}
```
- `201 Created` — User registered, cookie set, returns `{ user, token }`.
- `400 Bad Request` — Validation errors.
- `409 Conflict` — Email already registered.

### `POST /api/auth/login`
Rate-limited (20 requests / 15 min per IP in non-test environments).

**Body:** `{ "email": "...", "password": "..." }`
- `200 OK` — Cookie set, returns `{ user, token }`.
- `401 Unauthorized` — Invalid email/password.
- `403 Forbidden` — Account deactivated.

### `POST /api/auth/logout`
Clears the `fixmate_token` cookie.
- `200 OK`

### `GET /api/auth/me` *(Protected)*
Returns the authenticated user's profile (password excluded).

### `PATCH /api/auth/me` *(Protected)*
Updates safe profile fields: `name`, `phone`, `unit`. Never allows changing `role`, `email`, or `isActive`.

---

## Complaints (`/api/complaints`)

All routes require authentication.

### `GET /api/complaints/dashboard` *(Role: `user`)*
Returns user-scoped summary counts, 6-month trend data, status/category chart data, and 5 most recent complaints.

### `POST /api/complaints` *(Role: `user`)*
Accepts `multipart/form-data` (or JSON without file).

| Field | Required | Constraints |
| --- | --- | --- |
| `title` | Yes | 5–120 chars |
| `description` | Yes | 10–2000 chars |
| `category` | Yes | `Electrical`, `Plumbing`, `Internet / Wi-Fi`, `Cleaning`, `Furniture`, `Security`, `Other` |
| `location` | Yes | 2–200 chars |
| `priority` | No | `Low`, `Medium` (default), `High`, `Urgent` |
| `image` | No | JPG, PNG, WEBP, max 5 MB (requires Cloudinary env vars) |

- `201 Created` — Always starts as `Pending`, generates atomic `FM-YYYY-XXXX` ticket ID, logs `COMPLAINT_CREATED`.
- `503 Service Unavailable` — Image attached while Cloudinary is not configured.

### `GET /api/complaints` *(Protected)*
Scoped automatically to current user (residents see own, technicians see assigned, admins see all).

Query params: `page`, `limit` (max 100), `search`, `status`, `category`, `priority`, `sort` (`newest`, `oldest`, `updated`).

### `GET /api/complaints/:id` *(Protected, Ownership Checked)*
Returns `{ complaint, history }`.
- `400` — Invalid ObjectId.
- `403` — Resident accessing someone else's ticket, or technician accessing unassigned ticket.
- `404` — Ticket not found.

### `GET /api/complaints/:id/history` *(Protected, Ownership Checked)*
Returns chronological (newest first) `Activity` audit records for the ticket.

### `PATCH /api/complaints/:id/cancel` *(Owner or Admin)*
Body: `{ "reason": "Optional reason" }`.
- Residents may cancel `Pending` or `Assigned` tickets.
- Admins may cancel any non-terminal ticket.

### `DELETE /api/complaints/:id` *(Owner or Admin)*
- Residents may delete only `Pending` or `Cancelled` tickets.
- Admins may delete any ticket. Cleans up activity logs and Cloudinary asset if present.

### `POST /api/complaints/:id/feedback` *(Creator only, `status === "Resolved"`)*
Body: `{ "rating": 5, "comment": "Optional comment" }`.
- `200 OK` — Saves feedback and logs `FEEDBACK_SUBMITTED`.
- `400 Bad Request` — Complaint not yet resolved.
- `403 Forbidden` — Not the complaint creator.
- `409 Conflict` — Feedback already submitted.

---

## Admin (`/api/admin`)

Every route requires `role: "admin"`.

### `GET /api/admin/dashboard`
Live aggregations: `summary` (totals, `totalTechnicians`, `activeTechnicians`, `totalUsers`, `avgResolutionHours`, `avgRating`), `charts` (`statusBreakdown`, `categoryBreakdown`, `priorityBreakdown`, `monthlyTrends`), `recentComplaints`, `technicianWorkload`.

### `GET /api/admin/complaints`
Paginated list of all complaints with `search`, `status`, `category`, `priority`, `assignedTo`, `startDate`, `endDate`, `sort`.

### `PATCH /api/admin/complaints/:id/assign`
Body: `{ "technicianId": "<ObjectId>", "note": "Optional" }`.
Validates target user is an **active** technician. Transitions `Pending → Assigned`. Logs `TECHNICIAN_ASSIGNED` or `TECHNICIAN_REASSIGNED`.

### `PATCH /api/admin/complaints/:id/priority`
Body: `{ "priority": "Urgent", "note": "Optional" }`. Logs `PRIORITY_UPDATED`.

### `PATCH /api/admin/complaints/:id/status`
Body: `{ "status": "In Progress" | "Resolved" | "Cancelled", "resolutionNotes": "...", "note": "..." }`. Enforces `ALLOWED_STATUS_TRANSITIONS`.

### `GET /api/admin/users`
Paginated list of residents with complaint totals (`total`, `pending`, `resolved`).

### `GET /api/admin/users/:id/complaints`
Returns `{ user, complaints }` for a specific resident.

### `GET /api/admin/technicians`
Lists technicians with live workload (`total`, `assigned`, `inProgress`, `active`, `resolved`, `avgRating`). Supports `?activeOnly=true` and `?search=...`.

### `POST /api/admin/technicians`
Body: `{ "name", "email", "password", "specialization", "phone" }`. Creates a `technician` account.

### `PATCH /api/admin/technicians/:id/status`
Body: `{ "isActive": true | false }`. Activates or deactivates a technician.

### `GET /api/admin/reports`
Aggregated statistics with optional `category`, `startDate`, `endDate` filters, plus `technicianPerformance`.

### `GET /api/admin/reports/export`
Downloads filtered complaint records as a CSV file (`text/csv`), escaping formula characters (`=`, `+`, `-`, `@`).

---

## Technician (`/api/technician`)

Every route requires `role: "technician"`.

### `GET /api/technician/dashboard`
Personal workload metrics, rating, monthly trend & status charts, and active assigned jobs.

### `GET /api/technician/complaints`
Paginated complaints strictly filtered by `assignedTo: req.user._id`.

### `PATCH /api/technician/complaints/:id/status`
Body: `{ "status": "In Progress" | "Resolved", "resolutionNotes": "...", "note": "..." }`.
- Rejects with `403` if assigned to another technician.
- Enforces `Assigned → In Progress → Resolved`.
- Requires `resolutionNotes` (min 5 chars) when resolving.

### `POST /api/technician/complaints/:id/notes`
Body: `{ "note": "Progress update text" }`.
- Rejects with `403` if assigned to another technician.
- Appends `WORK_NOTE_ADDED` activity entry.
