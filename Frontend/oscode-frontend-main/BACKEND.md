# Backend APIs the frontend needs

This file tracks every API the frontend expects. Nothing here should be faked in
production.

## Existing backend (already used)

- `GET  /api/v1/users/me` — current application user.
- `POST /api/v1/users/me` — provision application user from Supabase session.
- `GET/POST/PATCH /api/v1/profiles/me` — profile create / read / academic details.
- `PATCH /api/v1/profiles/me/{name,enrollment-number,phone-number,academic-details,profile-image}`
- `GET /api/v1/academic-options/{courses,departments,specializations,academic-years}`
- Public events, registrations, attendance session/scan/records.
- Admin profiles/events/registrations/attendance.

## 1. Account and sign-up

### Required profile fields
The frontend now requires, on sign-up and for completion of existing profiles:

1. full name
2. enrollment number
3. branch / course (existing `course` + `department`)
4. year (existing `academicYear`)
5. **college email** — new field, `UserProfile.collegeEmail` and
   `ProfileInput.collegeEmail`.

### New API

- `PATCH /api/v1/profiles/me/college-email`
  - Body: `{ "collegeEmail": "name@amity.edu" }`
  - Returns `UserProfile`.
- Add `collegeEmail` to `POST /api/v1/profiles/me` and to admin profile
  create/update (`PATCH /api/v1/admin/profiles/{userId}/college-email`).

### Server rules
- **College email domain must be enforced on the server.** The exact domain is
  still to be confirmed by the chapter lead; do not hard-code a guessed domain.
- Sign-up must state what is collected and why (name, enrollment number,
  branch/year, college email, optional photo).
- **Enrollment number unique per account.** Return `409` with a field error for
  duplicates.
- Enrollment numbers and emails are **never** exposed publicly.

### Profile completion
- Existing users with missing required fields must be asked to complete them
  before registering/checking in. The frontend shows a banner and the form is
  already editable.

## 2. Attendance QR (personal)

Each account gets a personal QR shown on `/profile`.

- `GET /api/v1/profiles/me/qr`
  - Returns `{ "token": "<random>", "issuedAt": "...", "version": 1 }`.
  - The token is **random and replaceable**, holds **no personal details**.
- `POST /api/v1/profiles/me/qr/rotate` — issue a new token, invalidating the old.

### Admin scan
- `POST /api/v1/admin/events/{eventId}/attendance/scan` (used by
  `scanPersonalQr(eventId, token)` and the new admin scan screen)
  - Body: `{ "token": "<scanned personal token>" }`
  - Server resolves the token to a user, enforces **one attendance per person
    per event**, and returns
    `{ "message", "studentName", "photoUrl", "markedAt", "alreadyMarked" }`.
  - After a scan the admin sees **name and photo only** (to catch shared
    screenshots); no other personal details.
- Keep the existing event-session QR + `/api/attendance/scan` flow working until
  the personal QR flow ships.

## 3. Merge Rush scores and leaderboard

Scores may be rewarded, so scores are only accepted for signed-in users.

- `POST /api/v1/games/merge-rush/runs` — server issues a run
  `{ "runId", "issuedAt", "expiresAt" }`.
- `POST /api/v1/games/merge-rush/scores`
  - Body: `{ "runId", "score", "durationMs" }`
  - Server rejects impossible scores (score vs duration), repeated runs,
    replayed run ids, and rate limits by user/IP.
- `GET /api/v1/games/merge-rush/leaderboard?limit=5` (public)
  - Returns `{ "entries": [{ "rank", "name", "score" }] }`
  - **Name and score only.** No email, enrollment number, or user id.
- Admin: `DELETE /api/v1/admin/games/merge-rush/scores/{scoreId}` to remove
  scores.

## 4. Development-only mock data

Until these endpoints exist, mock data is used **in development only**:

- Leaderboard sample: `src/lib/api/leaderboard.ts` (only when
  `NODE_ENV !== "production"`).
- Personal QR sample: `src/features/profile/my-qr-panel.tsx` (labelled as a
  non-valid development preview).

**Production must never show fake scores or a fake QR.**

## 5. Pages hidden until real content exists

- `/team`, `/projects`, `/gallery` return 404 in production while their content
  arrays in `src/content/site-data.ts` are empty, and their nav/footer links are
  hidden. In development they render clearly labelled placeholders.

## 6. Admin workspace (accounts, events, admin phase)

### Server-side authorization (required)
Every admin route must verify the bearer token and reject callers without an admin role with `403`. This applies to both prefixes:
- `/api/admin/**`
- `/api/v1/admin/**`

The frontend proxy only forwards `Authorization`; it does not enforce roles. The current `/admin` gate is a UI check and is bypassed only when `NEXT_PUBLIC_DEMO_MODE=true` for local mock previews. Production must keep the role check on the backend.

### Admin overview metrics — new
`GET /api/admin/stats`
Response:
```json
{
  "events": 4,
  "members": 12,
  "registrations": 31,
  "checkIns": 18
}
```
Required for real dashboard counts. The frontend shows `Not connected yet` until this exists.

### Events — one new action
Existing endpoints are used for list/filter/sort, create, read, replace, delete, publish, complete, cancel, and speaker CRUD under `/api/admin/events`.

Add:
- `PATCH /api/admin/events/{eventId}/unpublish` — move a `PUBLISHED` event back to `DRAFT` or `UPCOMING`, returning the updated event.
- Ensure `DELETE /api/admin/events/{eventId}` enforces admin role.

### Registrations
Existing endpoints used:
- `GET /api/admin/registrations`
- `GET /api/admin/events/{eventId}/registrations`
- `GET /api/admin/registrations/{registrationId}`
- `DELETE /api/admin/registrations/{registrationId}`

Current frontend search filters the loaded page. For full-directory search and export, add:
- optional `search` query parameter on the registration list endpoints (matches event title, attendee email, user ID, registration ID)
- optional `GET /api/admin/registrations/export.csv` returning the filtered roster as CSV (or document that clients export the loaded page only)

Deletion must remain admin-only.

### Attendance / check-in
Existing endpoints used:
- `/api/admin/events/{eventId}/attendance` (list/search)
- `/api/admin/events/{eventId}/attendance/summary`
- `/api/admin/events/{eventId}/attendance/session` and `/session/current` and `/session/settings`
- `/api/admin/events/{eventId}/attendance/scan`
- `POST /api/admin/events/{eventId}/attendance/{userId}`
- `DELETE /api/admin/events/{eventId}/attendance/{attendanceId}`

Manual enrollment check-in uses the existing:
1. `GET /api/v1/admin/profiles/enrollment/{enrollmentNumber}`
2. `POST /api/admin/events/{eventId}/attendance/{userId}`

Confirm these are admin-only and return `alreadyMarked` for duplicate scans. Optionally add a direct `POST /api/admin/events/{eventId}/attendance/enrollment/{enrollmentNumber}` if the two-step lookup should be server-side.

### Content management modules — new backend work
The admin now shows planned modules marked `Not connected yet`. Add APIs and tables for:
- **Team**
  - `GET /api/admin/team-members`, `POST /api/admin/team-members`, `PATCH/DELETE /api/admin/team-members/{id}`
  - fields: name, role, photo, GitHub/LinkedIn/Instagram URLs, visibility
  - separate faculty entries: coordinator and advisor (name, designation, photo, visibility)
- **Projects**
  - `GET/POST/PATCH/DELETE /api/admin/projects`
  - fields: title, summary, builders, stack, repo URL, live URL, image, visibility
- **Gallery**
  - `GET/POST/PATCH/DELETE /api/admin/gallery`
  - fields: image, caption, date, width, height, order, visibility
- **Announcements**
  - `GET/POST/PATCH/DELETE /api/admin/announcements`
  - fields: title, body, status (draft/published), publishAt, pinned
- **Enquiries**
  - `GET /api/admin/enquiries`, `PATCH /api/admin/enquiries/{id}`, `DELETE /api/admin/enquiries/{id}`
  - fields: name, email, message, status (new/read/resolved)

All new content-management endpoints must allow image uploads, validate image size/type, and require admin role. No database migration for these should be applied without approval.

### Demo preview mode
- `NEXT_PUBLIC_DEMO_MODE=true` enables local mock admin data and mock event data.
- `/admin/**` uses in-memory mock data only; it sends no `/api/` requests.
- The flag must never be enabled on the live deployment.
- Demo mode bypasses the admin gate only for local preview; normal live protection remains unchanged.
