# Dr. Puspak Samal – Express API

Node 22 + Express 5 + MongoDB (Mongoose). Serves the doctor portfolio's appointment enquiries and the
admin / receptionist dashboard. The existing Python AI voice service is integrated in a later phase.

## Setup

```bash
cd backend
npm install
cp .env.example .env      # then fill in the values (see below)
npm run dev               # http://localhost:5000/api/v1 – restarts on file changes
```

You need a MongoDB database: a local MongoDB (`mongodb://127.0.0.1:27017/drpuspak`) or a MongoDB Atlas
connection string in `MONGODB_URI`.

## Staff accounts

| Account | How it is created | Can log in |
|---|---|---|
| Admin / Doctor | From `ADMIN_*` in `.env`, on first start | Immediately |
| Receptionist (from .env) | From `RECEPTIONIST_*` in `.env`, on first start | Immediately |
| Receptionist (self-registered) | `/register` page on the website | Only after the doctor approves it in **Staff & Approvals** |

- Login works with **email or phone number** + password, plus the chosen login type (Admin / Receptionist).
  The server checks the stored role, so choosing "Admin" never grants admin access.
- Accounts in `.env` are created only if they don't exist. Editing `.env` later does **not** change an existing
  account on restart. To apply new `.env` values (e.g. a new password), run:

  ```bash
  npm run seed -- --reset
  ```

- When the doctor rejects or disables a receptionist, that person is signed out immediately.

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Start with auto-restart (`node --watch`) |
| `npm start` | Start for production |
| `npm run seed` | Create missing `.env` accounts (`-- --reset` to overwrite them) |
| `npm run upload:media` | Upload the website images to Cloudinary (`-- --videos <folder>` for testimonial videos) |

## Environment variables

See `.env.example` for the full list with comments. Key ones:

| Variable | Notes |
|---|---|
| `MONGODB_URI` | Required |
| `JWT_SECRET` | Required. 32+ random characters in production |
| `FRONTEND_URL` | Required. Allowed browser origin(s), comma-separated |
| `SESSION_HOURS` | Login lifetime (default 12) |
| `COOKIE_SAMESITE` / `COOKIE_SECURE` / `COOKIE_DOMAIN` | Defaults: `lax`/insecure in development, `none`/secure in production |
| `ADMIN_*`, `RECEPTIONIST_*` | Name, email, phone (10-digit mobile) and password of the pre-approved accounts |

Never commit `.env`.

## API (v1)

All responses use `{ success, message, data }` (errors: `{ success: false, message, code, details? }`).

| Method | Path | Access |
|---|---|---|
| GET | `/api/v1/health` | Public |
| POST | `/api/v1/auth/login` | Public (rate-limited) – `{ identifier, password, role }` |
| POST | `/api/v1/auth/register` | Public (rate-limited) – receptionist only, created as `pending` |
| GET | `/api/v1/auth/me` | Logged in |
| POST | `/api/v1/auth/change-password` | Logged in – `{ currentPassword, newPassword, confirmPassword }`; signs out other devices |
| POST | `/api/v1/auth/logout` | Any |
| GET | `/api/v1/users?status=&search=` | Admin |
| PATCH | `/api/v1/users/:id/status` | Admin – `{ status: active \| rejected \| disabled, reason? }` |
| POST | `/api/v1/enquiries` | Public (rate-limited) – contact form / appointment request (`subject`, `clinic`, `preferredDate`, `preferredTime` optional) |
| GET | `/api/v1/enquiries` | Admin or receptionist |
| GET | `/api/v1/dashboard/stats` | Staff – patient, follow-up and call counts (IST "today") |
| GET | `/api/v1/categories` | Staff |
| POST / PUT / DELETE | `/api/v1/categories[/:id]` | Admin – delete only if unused, otherwise deactivate |
| GET | `/api/v1/patients` | Staff – `search, category, followUp=today\|overdue\|due\|upcoming\|week\|none, followUpFrom/To, gender, lastCallStatus, doNotCall, sort, page, limit, idsOnly` |
| GET | `/api/v1/patients/:id` | Staff – patient + follow-ups + recent calls |
| POST | `/api/v1/patients` | Staff |
| PUT | `/api/v1/patients/:id` | Staff – only fields sent are changed |
| DELETE | `/api/v1/patients/:id` | Admin – **archives** (call history and follow-ups are kept) |
| PATCH | `/api/v1/patients/:id/restore` | Admin |
| POST | `/api/v1/patients/import` | Staff – multipart `file` (.csv/.xlsx, ≤2 MB, ≤2000 rows); `dryRun=true`, `onDuplicate=skip\|update`, `defaultCategory` |
| GET / POST | `/api/v1/follow-ups` | Staff – `date=today\|overdue\|due\|upcoming\|week, status, category, search, from, to` |
| PUT | `/api/v1/follow-ups/:id` | Staff – reschedule, mark done / missed / cancelled |
| GET | `/api/v1/calls/agent-status` | Staff – is the Python AI service configured and reachable |
| POST | `/api/v1/calls/bulk` | Staff – `{ patientIds[≤200], purpose, requestKey (UUID) }` |
| GET | `/api/v1/calls`, `/api/v1/calls/:id` | Staff – history with status counts; detail |
| GET / POST / PUT / DELETE | `/api/v1/ai/knowledge[/:id]` | **Admin only** |

### Portfolio (public website content)

The public website reads everything from these endpoints; the doctor edits it under **Dashboard → Portfolio**.
Public `GET` requests return **published** items only. Every write requires the admin role (receptionists get 403).

| Method | Path | Access |
|---|---|---|
| GET | `/api/v1/portfolio` | Public – one payload for the homepage (settings, clinics, services, testimonials, videos, awards, publications, latest blogs, education categories) |
| GET | `/api/v1/portfolio/settings`, `/api/v1/portfolio/hero` | Public |
| PUT | `/api/v1/portfolio/settings` | Admin – replaces the sections sent: `profile, highlights, practiceFocus, philosophy, whyChoose, education, career, contact, social, youtube, hero` |
| GET | `/api/v1/portfolio/summary` | Admin – published/draft counts |
| GET | `/api/v1/{type}`, `/api/v1/{type}/:slug` | Public – published items (`?page&limit`; blogs and articles also `?category=<slug>`; services `?group=clinic` or `care`) |
| GET | `/api/v1/{type}/manage`, `/manage/:id` | Admin – drafts included (`?status&search`) |
| POST / PUT / DELETE | `/api/v1/{type}[/:id]` | Admin |
| GET | `/api/v1/media/status` | Admin – are Cloudinary uploads available |
| POST | `/api/v1/media` | Admin – multipart `file` (image ≤8 MB, PDF ≤15 MB, video ≤60 MB) → Cloudinary URL |
| GET | `/api/v1/public-chat/status` | Public – is the AI assistant available |
| POST | `/api/v1/public-chat`, `/:id/messages`, `/:id/end` | Public, rate-limited – website chat widget (header `X-Chat-Token`) |

`{type}` = `blogs`, `education/categories`, `education/articles`, `testimonials`, `testimonial-videos`, `awards`, `publications`,
`clinical-services`, `clinics`.

Rules worth knowing:
- Images must be a Cloudinary URL or `site:<file>` (an image bundled with the website) – the website's CSP only allows these.
  Videos: `/videos/<file>`, a Cloudinary/https `.mp4`/`.webm`, or a YouTube link (YouTube is not allowed for hero backgrounds).
- Testimonials and patient videos can't be published until `consent` is ticked. Ratings and dates are optional and never filled in automatically.
- Slugs are generated from the title, kept unique, and only change when edited explicitly.
- On first start the existing website content (verified, see `PHASE1_FINDINGS.md`) is inserted once from
  `src/utils/portfolioSeedData.js`; afterwards it is never re-inserted (deleted items stay deleted).
- Without Cloudinary keys uploads return 503 with an explanation; links and website images still work.
- Website chats are stored as Live Chat conversations with `source: "website"`; staff can read them but not type into them.

### Patient import columns

Header names are matched loosely (case and punctuation ignored). Required: **Name**, **Phone**, and **Category**
(or pass `defaultCategory`). Optional: Age, Gender (M/F/Other), Date of Birth, Treatment/Diagnosis, Surgery,
Surgery Date, Appointment Date, Follow-up Date, Language (Odia/Hindi/English), Notes/Remarks.
Dates: `DD-MM-YYYY`, `DD/MM/YYYY`, `YYYY-MM-DD`, or real Excel date cells. Run with `dryRun=true` first to see errors.

### Bulk calling and the Python AI service

`POST /calls/bulk` checks each patient (exists, not archived, not opted out with *do not call*, valid phone, no call
already queued), stores eligible calls as `queued`, and forwards them to the Python service
(`services/pythonAgentService.js`). Duplicate submissions are blocked by the `requestKey` and by a unique database
index, so a patient can never be queued twice at the same time.

The existing Python service does **not** have an outbound-calling endpoint yet (see `PHASE1_FINDINGS.md` §6.4):

| Situation | Result |
|---|---|
| `PYTHON_AGENT_URL` empty | `503 AI_SERVICE_NOT_CONFIGURED`, nothing stored |
| Python reachable but endpoint missing (today) | `501 AI_ENDPOINT_MISSING`, calls stored as `failed` with the reason |
| Python unreachable / bad API key / unexpected response | `503` / `502`, calls stored as `failed` |
| Python implements §6.4 | Confirmed calls `queued` with the Python call id; unconfirmed ones `failed` |

No response is ever treated as success unless the Python service explicitly confirms it.

### Python AI service integration

The full contract for the Python team is in **[PYTHON_INTEGRATION.md](PYTHON_INTEGRATION.md)**. Summary:

- **Capability detection** – Express reads the service's FastAPI `/openapi.json` and enables bulk calling, call status,
  recordings and knowledge sync only when the matching endpoint exists. Check it live under **Settings → AI integration**.
- **Call results** – the Python service POSTs signed events to `POST /api/v1/integrations/python/call-events`
  (HMAC-SHA256 with `PYTHON_WEBHOOK_SECRET`, 5-minute replay window). Fallback: polling every `CALL_SYNC_INTERVAL_SEC`
  (only if the call-status endpoint exists) and a per-call **Refresh status** button (`POST /api/v1/calls/:id/sync`).
- **Stale calls** – no update for `CALL_STALE_HOURS` → marked failed with that reason, so the patient can be called again.
- **Completed calls** close the follow-up call they were made for.
- **AI knowledge** – `POST /api/v1/ai/knowledge/:id/sync` and `POST /api/v1/ai/knowledge/sync` (admin). An entry is "synced"
  only after the Python service confirms it; deleting a synced entry removes it from the Python service first.

| Method | Path | Access |
|---|---|---|
| POST | `/api/v1/integrations/python/call-events` | Python service (signed) |
| GET | `/api/v1/integrations/status?refresh=true` | Admin |
| POST | `/api/v1/integrations/sync` | Admin – run status sync now |
| POST | `/api/v1/calls/:id/sync` | Staff |
| POST | `/api/v1/ai/knowledge/:id/sync`, `/api/v1/ai/knowledge/sync` | Admin |
| DELETE | `/api/v1/ai/knowledge/:id?force=true` | Admin – delete locally even if removal from Python fails |
| GET | `/api/v1/calls/:id/recording` | Staff – streams the recording from the Python service (Range supported, `no-store`) |
| GET | `/api/v1/chat/conversations[?status=&search=]` | Staff |
| GET | `/api/v1/chat/conversations/:id` | Staff |
| POST | `/api/v1/chat/conversations` | Staff – `{ patientId }` or `{ name?, phone }`; calls Python `/chat/start` |
| POST | `/api/v1/chat/conversations/:id/messages` | Staff – `{ text }`; returns the AI reply (nothing stored as a reply if the AI fails) |
| POST | `/api/v1/chat/conversations/:id/end` | Staff – Python saves the summary |
| PATCH | `/api/v1/chat/conversations/:id/attention` | Staff – acknowledge an AI emergency flag |

## Security

- Passwords hashed with bcrypt (12 rounds); never returned by the API.
- JWT in an `httpOnly` cookie (not readable by JavaScript). The user is re-checked on every request.
- Role checks in middleware (`requireRole`) – the frontend only mirrors them.
- Helmet headers, CORS limited to `FRONTEND_URL`, 100 KB body limit, rate limits on login, registration and enquiries.
- Request bodies are never logged; errors don't expose stack traces to clients.

## Deployment

See the step-by-step guide in the [project README](../README.md#deployment) (Render, EC2, Atlas, Vercel).

### Notes

- **Render / EC2:** set the environment variables in the host, `NODE_ENV=production`, start with `npm start`.
- If the frontend (e.g. Vercel) and API are on different domains, the cookie needs `SameSite=None; Secure`
  (the production default). Some browsers (Safari) restrict such cookies; hosting the API on a subdomain of the
  website (e.g. `api.drpuspaksamal.com`) avoids this.
