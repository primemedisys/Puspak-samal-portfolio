# Prof. Dr. Puspak Samal – Portfolio Website & Clinic Dashboard

A public portfolio website for Prof. Dr. Puspak Samal (Orthopaedic & Spine Surgeon, Bhubaneswar) with a
protected dashboard for the doctor and reception team, connected to the existing Python AI voice agent.

```
Browser ──► doctor-portfolio (React, Vercel) ──► backend (Express, Render/EC2) ──► MongoDB Atlas
                                                         │
                                                         ├──► Python AI voice agent (separate deployment)
                                                         └──► Cloudinary (website media)
```

The browser only ever talks to Express. Python service credentials, Cloudinary secrets and the JWT secret
live only in `backend/.env`.

| Folder | What it is | Docs |
|---|---|---|
| `doctor-portfolio/` | React 19 + Vite + Tailwind v4 – public website and dashboards | this file |
| `backend/` | Node 22 + Express 5 + Mongoose – API, auth, Python integration | [backend/README.md](backend/README.md) |
| `backend/PYTHON_INTEGRATION.md` | Exact API contract for the Python team | [link](backend/PYTHON_INTEGRATION.md) |
| `PHASE1_FINDINGS.md` | Content/media inventory of the old website, decisions, security findings | [link](PHASE1_FINDINGS.md) |

## Features

**Public website** (white, compact, one font – Inter) – full-background video hero with a typed name, animated
dot field and slide controls; sticky navbar with scroll progress; floating social "flower" menu, call, WhatsApp
and AI-assistant chat; about preview; clinical-expertise and care carousels with service detail pages; two clinic
appointment cards with a booking modal that opens WhatsApp (and stores the request); YouTube videos; patient
feedback; patient video testimonials (one centred video, plays only while visible); blogs; patient education
(categories, FAQs, articles); full About page (timeline, training, philosophy, awards, publications); contact form
and map. Smooth scrolling (GSAP ScrollSmoother on mouse/trackpad, native on touch, off for reduced motion).

All public content comes from MongoDB through the API and is edited by the doctor in **Dashboard → Portfolio**.
The initial content is the verified text and images of the existing drpuspaksamal.com site (seeded once on first
start). Fees, ratings, review dates, YouTube view counts, publications and testimonial videos are left empty until
the doctor enters real values.

**Dashboard** (`/login`) – two separate workspaces:

| | Admin / Doctor (`/admin`) | Receptionist (`/reception`) |
|---|---|---|
| Patients: list, filters, add/edit, import CSV/Excel | ✅ | ✅ |
| Archive / restore patients | ✅ | – |
| Follow-ups, bulk “Forward to AI agent”, call queue & history | ✅ | ✅ |
| Call details: summary, transcript, recording playback | ✅ | ✅ |
| Live Chat with the AI assistant | ✅ | ✅ |
| Website enquiries | ✅ | ✅ |
| AI Training (knowledge for the AI agent) | ✅ | – (403) |
| Staff approvals, patient categories, AI integration settings | ✅ | – (403) |
| **Portfolio module**: profile & homepage, blogs, patient education, articles, testimonials, patient videos, awards, publications, clinical services, clinics | ✅ | – (403) |
| Website chats (read-only, labelled “Website”) in Live Chat | ✅ | ✅ |
| Change own password | ✅ | ✅ |

The doctor switches between the **AI Voice Agent** and **Portfolio** modules at the top of the sidebar.

Receptionists can self-register at `/register`; they can log in only after the doctor approves them.
Login works with email **or** phone number. Every restriction is enforced by the API, not only the menu.

## Run locally

Requirements: Node.js 22+, a MongoDB database (local MongoDB Community Server or a MongoDB Atlas URI).

```bash
# 1. API
cd backend
npm install
cp .env.example .env          # fill in MONGODB_URI, JWT_SECRET, ADMIN_*, RECEPTIONIST_*
npm run dev                   # http://localhost:5000/api/v1  (creates the .env accounts + categories on first start)

# 2. Website + dashboard (second terminal)
cd doctor-portfolio
npm install
cp .env.example .env          # VITE_API_URL=http://localhost:5000/api/v1
npm run dev                   # http://localhost:5173  → /login
```

Generate a JWT secret: `node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"`

### Environment variables

Frontend (`doctor-portfolio/.env`) – **only** `VITE_API_URL`. Everything with `VITE_` ends up in the public
JavaScript, so never put secrets there.

Backend (`backend/.env`) – see [`backend/.env.example`](backend/.env.example) for comments:

| Variable | Required | Notes |
|---|---|---|
| `MONGODB_URI` | ✅ | Atlas: `mongodb+srv://…/drpuspak` |
| `JWT_SECRET` | ✅ | ≥ 32 random characters (enforced in production) |
| `FRONTEND_URL` | ✅ | Allowed origin(s), comma-separated, no trailing slash |
| `NODE_ENV` | prod | `production` → secure cookies, HSTS, no error details |
| `ADMIN_*`, `RECEPTIONIST_*` | ✅ | Pre-approved accounts created on first start |
| `SESSION_HOURS`, `COOKIE_SAMESITE`, `COOKIE_SECURE`, `COOKIE_DOMAIN`, `TRUST_PROXY` | – | Sensible defaults |
| `PYTHON_AGENT_URL`, `PYTHON_AGENT_API_KEY`, `PYTHON_WEBHOOK_SECRET` | – | AI features show “not connected” until set |
| `CALL_SYNC_INTERVAL_SEC`, `CALL_STALE_HOURS` | – | Call-status polling (default 60 s) / stale calls (24 h) |
| `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | – | Only for the media upload script |

## Media

- **Hero videos**: put `hero-slide-1.mp4` … `hero-slide-4.mp4` in `doctor-portfolio/public/videos/`
  (keep each under ~5 MB, 1280–1920 px wide, H.264, no audio), or upload a video in **Portfolio → Profile &
  Homepage → Homepage hero**. Slide paths, captions, poster images and timing are edited there. A slide whose video
  is missing shows its poster image.
- **Content images, PDFs and testimonial videos**: upload them in the Portfolio pages (stored on Cloudinary), paste a
  Cloudinary/https link, or pick one of the website's bundled images.
- **Website images → Cloudinary** (once credentials are in `backend/.env`):
  ```bash
  cd backend
  npm run upload:media                                  # uploads src/assets/images, writes src/config/cloudinary-media.json
  npm run upload:media -- --videos "C:\path\to\testimonial-videos"   # also prints URLs for videoTestimonials
  ```
  Commit `cloudinary-media.json` and redeploy the frontend; images are then served from Cloudinary with
  automatic format/quality. Without it, the bundled (already resized) images are used.
- Patient testimonial videos and publications were unreachable on the old site (403/404). Their sections stay
  hidden until the doctor adds them in the Portfolio module.

## Deployment

Recommended domains: website on `drpuspaksamal.com` (Vercel) and API on `api.drpuspaksamal.com`
(Render/EC2). Same-site domains keep the login cookie working in every browser (Safari blocks third-party
cookies when the API is on a different site, e.g. `*.onrender.com`).

### 1. MongoDB Atlas
Create a cluster and a database user; copy the `mongodb+srv` URI into `MONGODB_URI`. Restrict *Network Access*
to the API server's IPs (Render: its outbound IPs; EC2: the instance's Elastic IP). Enable backups – this
database holds patient information.

### 2. Backend on Render
- New **Web Service** → repository → **Root directory** `backend`
- Build `npm ci` · Start `npm start` · Health check path `/api/v1/health`
- Environment: all variables above with `NODE_ENV=production`, `FRONTEND_URL=https://drpuspaksamal.com,https://www.drpuspaksamal.com`
- Add the custom domain `api.drpuspaksamal.com`.
- Use **one instance**: the call-status sync runs inside the process (several instances would just poll in
  parallel – harmless, but wasteful).

### 2b. Backend on AWS EC2 (alternative)
```bash
# Ubuntu, Node 22 installed
git clone <repo> && cd <repo>/backend && npm ci --omit=dev
cp .env.example .env && nano .env            # NODE_ENV=production, TRUST_PROXY=1 (behind nginx)
sudo npm i -g pm2 && pm2 start src/server.js --name drpuspak-api && pm2 save && pm2 startup
```
Put nginx (with a Let's Encrypt certificate) in front, proxying `https://api.drpuspaksamal.com` → `localhost:5000`.
If the API is ever exposed without a proxy, set `TRUST_PROXY=0`.

### 3. Frontend on Vercel
- New project → **Root directory** `doctor-portfolio` · Framework **Vite** · Build `npm run build` · Output `dist`
- Environment variable: `VITE_API_URL=https://api.drpuspaksamal.com/api/v1`
- `vercel.json` already adds the SPA rewrite, long-term caching for `/assets`, and security headers
  (Content-Security-Policy, X-Frame-Options, Referrer-Policy, Permissions-Policy).
- Update `public/sitemap.xml` / `robots.txt` if the domain is not `drpuspaksamal.com` (add new blog/service URLs
  after publishing them).
- The public pages load their content from the API, so host the API on a plan that does not sleep (a sleeping
  free instance makes the first visitor wait while it wakes up).

### 4. Python AI voice agent
Deployed separately (it already has a Dockerfile). Share with the Python team: the API URL, a long random
`PYTHON_AGENT_API_KEY` and `PYTHON_WEBHOOK_SECRET`, and `backend/PYTHON_INTEGRATION.md`. Check progress any
time under **Settings → AI integration** – each feature switches on when its Python endpoint appears.

## Security summary

- Passwords hashed with bcrypt; JWT in an `httpOnly`, `Secure`, `SameSite` cookie; sessions revoked instantly
  when access is disabled or the password changes.
- Role checks in Express middleware for every admin-only route; receptionists cannot reach AI training,
  staff, categories, archiving or AI configuration.
- Helmet (HSTS, no-sniff…), strict CORS, request validation on every route, rate limits on login,
  registration, enquiries and the webhook; 100 KB body limit (1 MB for signed webhooks only).
- Python webhooks are HMAC-signed with a 5-minute replay window; Python credentials never reach the browser.
- Recordings are streamed through Express to logged-in staff only (`no-store`, URL never exposed).
- No patient data in logs (ids only); no stack traces in production responses.
- `npm audit`: 0 vulnerabilities (frontend and backend) at the time of writing.

**Action outside this project:** the old drpuspaksamal.com site publishes its source map, which exposes an AES key
and payment-gateway–style keys (`R_KEY_ID` / `R_KEY_SECRET`). Rotate those keys and disable source maps there
(see `PHASE1_FINDINGS.md` §5).

## Waiting on external input

| Item | Needed from |
|---|---|
| Outbound/bulk calling, call status, transcripts, recordings, knowledge sync, API-key auth | Python team – endpoints in `PYTHON_INTEGRATION.md` |
| Direct patient messaging (WhatsApp/SMS) | Not available in the Python service; Live Chat uses its `/chat` AI assistant |
| Hero videos, testimonial videos, publication PDFs | Clinic |
| Cloudinary account | Clinic (then `npm run upload:media`) |
| Real admin/receptionist details and passwords | Replace the placeholder values in `backend/.env` |

## Notes

- No test framework is included (by request). The project was verified with scripted end-to-end checks against
  a throwaway database and a stand-in Python service during development.
- Dates and "today" are calculated in India Standard Time regardless of the server's time zone.
