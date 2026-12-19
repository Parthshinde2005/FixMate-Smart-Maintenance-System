# Development Notes & Architecture Decisions

This document explains the key technical decisions made while building **FixMate** so they are easy to review, verify, and explain during a technical interview.

---

## 1. Atomic Ticket ID Generation (`FM-YYYY-XXXX`)

- **Why not `Complaint.countDocuments() + 1`?**
  Counting existing documents causes two bugs:
  1. **Race condition**: Two concurrent submissions read the same count and try to insert the same `ticketId`.
  2. **Deletion collisions**: Deleting an older ticket shrinks the count and causes future IDs to collide.
- **How FixMate solves it**:
  A dedicated `Counter` collection stores `{ _id: 'complaint_2026', seq: Number }`. `generateTicketId()` executes `Counter.findOneAndUpdate({ _id: counterKey }, { $inc: { seq: 1 } }, { new: true, upsert: true })`. Because MongoDB guarantees single-document atomicity, concurrent requests always receive distinct sequential numbers.

---

## 2. Authentication: HttpOnly Cookies + Bearer Fallback

- **Primary mechanism**: On login/register, the backend sets an `HttpOnly`, `SameSite` cookie (`fixmate_token`). JavaScript cannot read HttpOnly cookies, which protects sessions from XSS token theft.
- **Production cross-origin consideration**: When the frontend runs on Vercel and the backend on Render (different origins), `COOKIE_SAME_SITE=none` and `secure: true` are required so browsers transmit cookies over HTTPS.
- **API client / testing fallback**: Some REST clients (Postman, Supertest) and strict privacy browsers benefit from `Authorization: Bearer <token>`. The backend `extractToken()` helper checks the HttpOnly cookie first, then falls back to the `Bearer` header. The frontend Axios client sends `withCredentials: true` and keeps any session token strictly in JS memory (never in `localStorage`).

---

## 3. Role-Based Access Control & Privilege Escalation Prevention

- Public signup (`POST /api/auth/register`) explicitly hardcodes `role: ROLES.USER` and ignores any `role` field supplied by the client.
- `PATCH /api/auth/me` allow-lists only `name`, `phone`, and `unit`.
- Every protected route reloads the user document from MongoDB in `authMiddleware.js` so deactivated accounts (`isActive: false`) lose access immediately instead of waiting for JWT expiry.
- Ownership checks run on the server:
  - Residents can read/cancel/delete/rate only complaints where `createdBy === req.user._id`.
  - Technicians can view/update/note only complaints where `assignedTo === req.user._id`.
  - Admins hold oversight via `/api/admin/*`, guarded by `authorize('admin')`.

---

## 4. State Machine Workflow Enforcement

Workflow transitions are centralized in `backend/utils/constants.js`:

```js
ALLOWED_STATUS_TRANSITIONS = {
  Pending: ['Assigned', 'Cancelled'],
  Assigned: ['In Progress', 'Cancelled'],
  'In Progress': ['Resolved', 'Cancelled'],
  Resolved: [],
  Cancelled: [],
};
```

Centralizing transitions guarantees both admin and technician controllers enforce identical rules and record every state change in the `Activity` collection.

---

## 5. Safe Image Uploads (Optional Cloudinary)

- Multer uses **memory storage** (`multer.memoryStorage()`) with strict validation:
  - Allowed MIME types: `image/jpeg`, `image/jpg`, `image/png`, `image/webp`
  - Allowed extensions: `.jpg`, `.jpeg`, `.png`, `.webp`
  - Size cap: 5 MB, max 1 file
- When Cloudinary environment variables are present, the buffer streams directly to Cloudinary (`upload_stream`) without leaving files on disk (essential on ephemeral hosts like Render).
- When Cloudinary is not configured, text-only complaints succeed normally, and uploading an image returns a clear `503 Service Unavailable` error instead of crashing or silently dropping the file.

---

## 6. CSV Formula-Injection Protection

`backend/utils/csv.js` escapes quotes and prefixes any cell starting with `=`, `+`, `-`, `@`, `\t`, or `\r` with a single quote (`'`) before wrapping in double quotes. This prevents spreadsheet apps (Excel/Sheets) from executing malicious formulas embedded in complaint titles or notes.

---

## 7. Real Analytics via MongoDB Aggregation

All dashboard stats and charts use `Complaint.aggregate(...)` pipelines (`$match`, `$group`, `$project`, `$lookup`). Zero hardcoded metrics are returned. `fillMonthlySeries()` backfills empty months in the last 6-month window so charts always render a continuous timeline even on a fresh database.

---

## 8. How to Verify Major Functionality

1. **Auth & RBAC**: Register a resident with `"role": "admin"` in JSON body — verify the returned user has `role: "user"`. Try calling `GET /api/admin/dashboard` with the resident token — verify `403`.
2. **Concurrent Ticket IDs**: Fire 5 simultaneous `POST /api/complaints` requests — verify all 5 receive unique sequential `FM-YYYY-XXXX` IDs.
3. **Technician Isolation**: Create two technicians, assign a complaint to Technician 1, and try updating it as Technician 2 — verify `403`.
4. **Workflow Enforcement**: Try moving an `Assigned` complaint directly to `Resolved` — verify `400`. Move `Assigned → In Progress → Resolved` with resolution notes — verify `200` and `Activity` log entries.
5. **Feedback Rules**: Try submitting feedback before resolution (`400`), after resolution (`200`), and a second time (`409`).
6. **Live Analytics & CSV**: Verify dashboard numbers match MongoDB documents and download `/api/admin/reports/export`.
