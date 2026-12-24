# Phase 1 – Inspection Findings & Proposed Architecture

Inspected on 2026-11-25. Sources:

1. https://drpuspaksamal.com/ (content source)
2. https://dr-nimai-charan.vercel.app/ (design reference)
3. https://github.com/primemedisys/Orthopedic-AI-Voice-Assistant (Python AI service, commit `ebcddc0`)

---

## 1. How the old website was inspected

`drpuspaksamal.com` is a Create-React-App SPA (Bootstrap 5, Swiper, Framer Motion). Its HTML is empty; all
content lives in the JS bundle. The site publishes its **source map**, so the original 57 source files were
recovered and read directly. Every item below comes from that source, not from guesswork.

Routes on the old site: `/`, `/about`, `/cranial`, `/spinal`, `/testimonial`, `/blog`, `/singleblog/:id`,
`/service/:serviceId`, `/contact`, `/login`, `/reminder` (private). Navbar items Knee, Hip, Trauma & Fracture,
Arthroscopy & Sports Medicine and Osteoporosis all link to `/err` (404) – **those pages never existed**.

---

## 2. Content inventory (verified, reusable)

### 2.1 Identity

| Item | Value on old site |
|---|---|
| Name | Prof. Dr. Puspak Samal |
| Title | Consultant / Senior Consultant Orthopaedic & Spine Surgeon |
| Degrees | MBBS, MS (Orthopaedics) |
| Tagline (hero) | "Specialized Care for Bones, Joints & Spine." |
| Mission quote | "My mission is to treat every patient with care, respect, and the highest standard of medical knowledge" |
| Motto | "Your Spine, Your Strength, Our Care." |
| City | Bhubaneswar, Odisha |

### 2.2 Biography (About page, "A Brief History")

- Senior Consultant Orthopaedics & Spine Surgeon at **KIMS Superspeciality Hospital, Bhubaneswar** (current).
- Formerly Senior Consultant Orthopaedics at **IMS & SUM Hospital** and **Professor of Orthopaedics at IMS & SUM
  Ultimate Medicare**, Bhubaneswar.
- Trained in trauma and spine surgery; joint replacement and arthroscopy; international trauma fellowship in Korea;
  spine surgery fellowship.

### 2.3 Education & fellowships

| Year | Qualification | Institution |
|---|---|---|
| 2008 | MBBS | MKCG Medical College & Hospital, Berhampur (Odisha) |
| 2012 | MS (Orthopaedics) | SCB Medical College & Hospital, Cuttack (Odisha) |
| 2015 | Senior Residency, Orthopaedics | PGIMER, Chandigarh |
| 2018 | Bi-Portal Endoscopic Spine Surgery | Hallym University Dongtan Sacred Heart Hospital, South Korea |
| 2019 | Fellowship, Orthopaedic Trauma | Korea University Guro Hospital, Seoul |
| 2020 | Fellowship, Spine Surgery | Stavya Spine Hospital & Research Institute, Ahmedabad |

### 2.4 Practice focus

Complex trauma (pelvis & acetabulum) · Endoscopic spine surgery (UBE & transforaminal, under local anaesthesia) ·
Joint replacement (TKR / THR) · Arthroscopy & sports medicine · Patient-centred, minimally invasive, evidence-based care.

"Why choose us": 01 Specialised Orthopaedic Expertise · 02 Advanced Endoscopic Spine & Trauma Care ·
03 Comprehensive Rehab & Follow-up (each with a one-line description on the old site).

### 2.5 Specialty clinics (Services) – 12 entries, each with a short description and a detail page

Pain Clinic · Cervical Clinic · Deformity Clinic · Degenerative Clinic · Endoscopy & Minimal Invasive Clinic ·
Osteoporosis Clinic · Trauma & Fracture Clinic · Tumour Clinic (detail page only) · Infection Clinic ·
Joint Replacement Clinic · Arthroscopy & Sports Medicine Clinic · Physiotherapy & Rehab Clinic.

Plus "special services": Surgical Treatment, Physical Therapy, Diagnostic, Preventive Care, and **DG Shipping**
(links to seafarersassociation.com – see decisions).

### 2.6 Spinal treatment page

Conditions: herniated/bulging disc, degenerative disc disease, scoliosis/deformity, spine fractures/trauma,
chronic back/neck pain, sciatica/nerve compression, spinal canal stenosis, spinal cord compression.
Also treatment types, benefits, safety and "when to seek help" text.

### 2.7 Hospitals, timings, contact

| Location | Timings |
|---|---|
| KIMS Super Speciality Hospital, Bhubaneswar | Mon–Sat, 9:00 AM – 5:00 PM |
| OrthoSpine Care, B13 HIG Duplex, BDA Colony, RBI Colony, Baramunda, Bhubaneswar 751003 | Mon–Sat, 6:00 PM – 7:30 PM |

- Emergency / helpline: +91 78733 66631, +91 78733 66632
- Email: info.orthospinecare@gmail.com
- WhatsApp: wa.me/917873366631
- Google Maps embed for OrthoSpine Care (URL recovered)
- Online booking: https://indiahealthsystem.com/ (reachable, 200)

### 2.8 Social

Facebook `profile.php?id=100093944354071` · Instagram `@dr_puspak_samal` ·
LinkedIn `dr-puspak-samal-a86771280` · YouTube `@Prof.Dr.PuspakSamalorthospinec` (reachable).

### 2.9 YouTube videos (4 unique; real titles fetched via YouTube oEmbed)

The old site showed invented titles ("Spine Surgery Explained", etc.) and repeated one video 3 times. Real titles:

| ID | Real title | Channel |
|---|---|---|
| `3u_Q2r2k2jI` | Knee Osteoarthritis – Dr Pushpak Samal – Sum Ultimate Medicare | Team Odia |
| `KeqX7nwJQy8` | Doctor online – Knee Pain and Treatment – Prof Dr Puspak Samal | MBC TV |
| `MtJcjEdSqto` | Dr. Puspak Samal – Orthopaedics & Spine Surgeon – SUM Ultimate Medicare – #WorldSpineDay2022 | SUM Ultimate Medicare |
| `TJY7JqqvZDI` | (Odia title) – Dr. Puspak Samal | DTV ODIA |

### 2.10 Patient reviews

Only **3 unique** text reviews (the old site repeats each twice): **Sandeep**, **Sasmita**, **Saswat** – full text
recovered. A line "Rated 4.9/5 by patients (615+ ratings, Ortho Spine Care listing)" also appears; its source
listing is not linked and cannot be verified.

### 2.11 Blogs – 6 entries (author "Guest")

1. When Should You See an Orthopedic Surgeon? (Jan 17 2025)
2. Understanding Osteoarthritis: Causes, Symptoms, and Relief (Dec 16 2024)
3. Joint Replacement Myths Busted! (Jul 15 2024)
4. Building Strong Bones at Every Age (Jul 10 2024)
5. **Duplicate of #3** (different image only)
6. Recovering After Orthopedic Surgery (Aug 27 2024)

Each has intro paragraphs, causes, symptoms, relief and a tip – full text recovered.

### 2.12 Awards & Recognition

3 images (`/award 1.jpeg`, `/award 3.jpeg`, `/award_2-removebg-preview.png`) – reachable. Captions on the old
site are generic placeholders ("Happy patient after treatment") and don't describe the awards.

---

## 3. Media inventory

| Asset | Location | Status |
|---|---|---|
| Doctor portraits: `puspak.png`, `dr.webp`, `puspakbgremove.png` (cut-out), `puspak.jpg` | `drpuspaksamal.com/static/media/` | ✅ 200 |
| Hero/ortho images: `orthopics.webp`, `orthopics2.webp`, `orthopics3.webp`, `orthopics4.jpg` | same | ✅ |
| Clinic / about: `img1.jpg`, `img2.jpg`, `why1.jpg`, `why2.jpg`, `bg.jpg`, `footer-bg.jpg` | same | ✅ |
| Services: `sur.webp`, `phy.webp`, `Diagonist.webp`, `prev.jpg`, `dg.png`, `spinal.png`, `cranial.png` | same | ✅ |
| Blog images `blog1–6.jpeg`, video thumbnails `thumbnail-1–4.jpg`, logo `orthologo.png` | same | ✅ |
| Award images (3) | site root | ✅ |
| **Patient testimonial videos** `test1/2/3.mp4` | `puspak.s3.ap-south-1.amazonaws.com` | ❌ **403 Forbidden** |
| **9 publication PDFs** (C1C2 TB & Myeloma, Nocardiosis, TKR, The Foot, IM Nail, …) | `drpuspaksamal.s3…` | ❌ **404 Not Found** |
| Cloudinary URLs | – | **None exist.** All media is bundled with the CRA build or on S3. |

**Consequence:** the testimonial-video and publications sections can't show real content until the files are
supplied. The new site will render these sections only when items exist (no placeholders posing as content).
Reachable images will be uploaded to Cloudinary once credentials are available (see §7).

---

## 4. Data-quality issues found in the old content (need the doctor's confirmation)

1. **Experience conflict:** About page says "over 15 years"; About section badge says "12+ YEARS EXPERIENCE".
2. **Spelling:** website uses **Puspak**; the Python service and some YouTube titles use **Pushpak**.
3. **"Cranial" page** describes *craniosacral therapy* (performed by chiropractors/massage therapists) with
   claims such as help with autism and immune support. It isn't orthopaedic surgery and makes unverified
   medical claims. Recommend **dropping** it.
4. **Spinal page** lists chiropractic care as a treatment type – worth the doctor reviewing.
5. **"DG Shipping"** service links to seafarersassociation.com with a generic description.
6. **Navbar pages** Knee, Hip, Trauma, Arthroscopy, Osteoporosis were never built (404). Only the 12 clinic
   descriptions exist for them.
7. **Python `data/clinic_info.json`** is marked "DEMO DATA" (timings Mon–Sat 10–6, fees ~₹500) and contradicts
   the website timings. The AI agent will tell callers these demo values until they're corrected.

---

## 5. Security findings on the existing systems (action recommended now)

1. **Leaked secrets on the live old site.** The public source map exposes `src/services/Secret.js`, which contains
   an AES key and two values named `R_KEY_ID` / `R_KEY_SECRET` (naming suggests a payment-gateway key pair, e.g.
   Razorpay). Anyone can read them. **Rotate those keys** and disable source maps on the old deployment
   (`GENERATE_SOURCEMAP=false`). I have not copied these values anywhere.
2. Old backend `api.drpuspaksamal.com` is live and the old site has a private `/reminder` module (create, search,
   send-bulk reminders with name, phone, age, address, diagnosis, visit date). If real patient data is stored
   there, decide whether to migrate it (§8).
3. Python service: CORS `allow_origins=["*"]` and **no API authentication on any endpoint**. Must be fixed before
   Express talks to it over the internet (see §6).

---

## 6. Python AI service – integration findings

**Stack:** FastAPI, LangGraph, OpenAI, PostgreSQL (own DB), Plivo/Twilio telephony, Sarvam/Bodhan speech (Odia,
Hindi, English). It is an **inbound AI receptionist**: patients call the clinic number and the bot answers.

### 6.1 Endpoints that actually exist

| Method | Path | Purpose |
|---|---|---|
| GET | `/`, `/health` | Service info, DB health (503 if down) |
| POST | `/chat/start` `{phone}` | Start a text test session → `{call_id, reply}` |
| POST | `/chat/message` `{call_id, phone, text}` | One caller turn → `{reply, urgency, verified, action}` |
| POST | `/chat/end` `{call_id}` | Save summary, alert doctor → `{summary}` |
| POST | `/voice/{plivo,twilio}/answer` | Inbound-call webhook (telephony provider only) |
| WS | `/voice/{plivo,twilio}/stream` | Live audio stream (telephony provider only) |
| POST | `/voice/*/stream-status`, `/transfer`, `/transfer-status` | Telephony callbacks |

Response envelope: `{status, message, data}`.

### 6.2 Capability check against the requested features

| Required capability | Exists? | Evidence |
|---|---|---|
| Submit patients / bulk outbound calls | ❌ **No** | No outbound dial code anywhere. Listed as *future Phase 4* ("reminder calls … driven by the doctor's Excel sheet") in `app/docs/03_…md`. |
| Call status / progress | ❌ No | `call_logs` table exists, but no endpoint reads it. |
| Call history | ❌ No | Same – data in Python's Postgres, no read API. |
| Recordings | ❌ No | Not recorded by design: "Metadata and short summaries are stored, **not recordings or transcripts**." |
| Transcripts | ❌ No | Built in memory to write the summary, then discarded. (Conversation state lives in LangGraph checkpoints, not exposed.) |
| AI summary | ⚠️ Partly | Stored in `call_summaries`; returned only by `/chat/end`. No read API. |
| Callbacks (patient requests) | ⚠️ Stored, no API | `callbacks` table; README says "No dashboard for callbacks" is a known gap. |
| AI knowledge / training | ❌ No API | Knowledge = `data/clinic_info.json`, `fixed_replies.json`, `emergency_rules.json`, loaded at startup. No upload endpoint, no reload. |
| Patient conversations / live chat | ⚠️ Not as specified | `/chat/*` is a **test harness where the user plays the caller**. There's no channel for staff to message a patient (no WhatsApp/SMS sending). |
| API authentication | ❌ None | No API key check on any route. |
| Patient records | Own `patients` table (name, phone, DOB) | Separate from our MongoDB; no sync API. |

### 6.3 What this means

Only the chat-test endpoints and health check can be integrated today. Bulk calling, call history, recordings,
transcripts and AI training **cannot work end-to-end** until the Python service exposes them. Per the brief, I will
not fake these. Express will be built fully, with the integration layer pointing at a clearly documented contract,
and the dashboard will show an honest "AI service not connected / endpoint not available" state.

### 6.4 Proposed Python endpoint contract (for whoever maintains the Python repo)

This is the minimum the dashboard needs. It's a request to the Python team, not code I'll write there.

```
Auth: header  X-API-Key: <PYTHON_AGENT_API_KEY>   (all routes below)

POST /api/v1/calls/outbound/bulk
  { batch_id, calls: [{ external_patient_id, name, phone, language?, purpose, context? }] }
  → { batch_id, accepted: [{ external_patient_id, call_id }], rejected: [{ external_patient_id, reason }] }

GET  /api/v1/calls/{call_id}
  → { call_id, status: queued|ringing|in_progress|completed|failed|no_answer|busy,
      started_at, ended_at, duration_s, urgency, outcome, summary, follow_up_recommendation,
      recording_available: bool, transcript: [{ role, text, at }] }

GET  /api/v1/calls?since=ISO&status=&limit=     (history, incl. inbound calls)
GET  /api/v1/calls/{call_id}/recording           (audio stream; only if recording is enabled)
POST /api/v1/calls/{call_id}/retry               (optional)

Webhook (Python → Express), optional but preferred over polling:
POST {EXPRESS_URL}/api/v1/integrations/python/call-events   signed with a shared secret

GET/PUT /api/v1/knowledge                        (clinic_info / FAQ entries + reload without restart)
GET  /api/v1/callbacks?status=pending
```

Note: storing recordings and full transcripts reverses a deliberate privacy choice in the Python design. It needs
the doctor's consent policy (the bot already tells callers the call "may be recorded").

---

## 7. Design reference (dr-nimai-charan.vercel.app) – what to adopt

Next.js + Tailwind site. Patterns worth adopting (not copying its brand or content):

- Hero: full-width, video on the right, text on the left; animated letter-by-letter name reveal; degree chips;
  "View Profile" + "Contact / Appointment Enquiry" CTAs; OPD timings line with "please confirm before travelling";
  social row; **4 slides** each with a caption + "About <topic>" link and "Slide n of 4" accessible label;
  `muted playsInline`, first video `preload="auto"`, the rest `preload="metadata"`.
- Sections: About summary with specialisation/qualifications/hospital fact cards, Clinical Expertise cards with
  "Learn more", Career Journey timeline, Contact with an enquiry form.
- **Responsible enquiry form**: "An enquiry is not a booking", "Do not include medical reports or diagnoses",
  enquiry type, preferred contact method (Phone/WhatsApp/Email), 600-char limit, explicit consent checkbox,
  emergency number. I recommend the same for this site (it also keeps medical data out of an unauthenticated form).

---

## 8. Decisions needed from you (before / during Phase 2)

**Resolved 2026-11-25:** D1 → **12+ years**. D2 → **Puspak Samal**. D4 → **keep DG Shipping with its link**.
Not answered, so the recommendation was applied: D3 Cranial page dropped; D6/D7 sections fall back or stay hidden;
D8 Express will be built integration-ready against §6.4.


| # | Question | My recommendation |
|---|---|---|
| D1 | Years of experience: 12+ or 15+? | Use whichever the doctor confirms; omit until then. |
| D2 | Spelling: Puspak or Pushpak? | "Puspak" (domain, LinkedIn, Instagram). |
| D3 | Keep the Cranial (craniosacral) page? | Drop it. |
| D4 | Keep "DG Shipping" service? What is it exactly? | Hide until described. |
| D5 | Keep "4.9/5, 615+ ratings" line? | Only with a link to the source listing. |
| D6 | Hero videos – do you have the 4 MP4s? | Until supplied, each slide falls back to a verified doctor/clinic image. |
| D7 | Testimonial videos & publication PDFs are dead (403/404). Can you supply them? | Sections stay hidden until supplied. |
| D8 | Python endpoints in §6.4: do you (primemedisys) maintain that repo and will add them? | Yes – I build Express against §6.4 and mark it "awaiting Python endpoints". |
| D9 | Migrate reminder records from the old `api.drpuspaksamal.com` backend? | Only via an export file you provide → `POST /patients/import`. |
| D10 | "Book Appointment" → keep indiahealthsystem.com, or use our own enquiry form? | Both: primary button to indiahealthsystem.com, plus our enquiry form. |
| D11 | Rotate the leaked keys on the old site (§5.1). | Do this now, independent of this project. |

---

## 9. Proposed final architecture

```
Dr puspak Profile/
├── doctor-portfolio/                 React 19 + Vite + Tailwind v4 (JS/JSX only)
│   ├── public/videos/hero-slide-1..4.mp4
│   ├── src/
│   │   ├── components/{common,layout,ui}/
│   │   ├── pages/        Home, About, Expertise, Services, ServiceDetail, Testimonials,
│   │   │                 Videos, Blogs, BlogDetail, Contact, Login, PrivacyPolicy, NotFound
│   │   ├── dashboard/
│   │   │   ├── components/  DataTable, StatCard, PatientForm, CallStatusBadge, ...
│   │   │   ├── layouts/     DashboardLayout (sidebar/topbar; nav driven by role)
│   │   │   ├── pages/       Overview, Patients, PatientDetail, FollowUps, CallManagement,
│   │   │   │                CallHistory, CallDetails, LiveChat, AITraining, KnowledgeBase,
│   │   │   │                Users (admin), Settings
│   │   │   └── DashboardRoutes.jsx
│   │   ├── context/   AuthContext, ThemeContext, ToastContext
│   │   ├── hooks/     useFetch, useDebounce, usePrefersReducedMotion
│   │   ├── services/  api.js (axios, baseURL = VITE_API_URL), authService, patientService,
│   │   │              callService, aiService, chatService
│   │   ├── config/    navigation.js, heroSlides.js, dashboardNav.js
│   │   ├── data/      siteContent.js – verified public content from §2 (bio, clinics, blogs, reviews)
│   │   └── utils/
│   ├── .env.example   VITE_API_URL=
│   └── vercel.json    SPA rewrite only
│
└── backend/                          Node 22 + Express 5 + Mongoose
    ├── src/
    │   ├── config/      db.js, cloudinary.js, env.js (fails fast on missing vars)
    │   ├── models/      User, Patient, Category, FollowUp, Call, KnowledgeBase, Enquiry
    │   ├── controllers/ auth, user, patient, category, followUp, call, ai, chat, enquiry, dashboard
    │   ├── routes/      one file per controller, mounted under /api/v1
    │   ├── middleware/  authMiddleware (JWT), roleMiddleware (requireRole), validate, errorHandler
    │   ├── services/    pythonAgentService.js (the ONLY place that knows Python URLs/keys),
    │   │                cloudinaryService.js
    │   ├── scripts/     createAdmin.js, uploadSiteMedia.js (one-time Cloudinary upload)
    │   ├── utils/       apiResponse.js, asyncHandler.js
    │   ├── app.js, server.js
    ├── .env.example
    └── README.md
```

### 9.1 Deviations from your suggested structure (and why)

- **`data/siteContent.js`** added: verified public content lives in one file, separate from components.
- **`Category` model** (name, slug, active, order), seeded with your 9 categories; admin can add/rename/deactivate.
  Patients reference categories by id. Simple and manageable without code changes.
- **`Enquiry` model + `POST /api/v1/enquiries`** (public, rate-limited): the appointment-enquiry form needs a backend.
- **`/api/v1/users`** (admin only): needed because receptionists can't self-register. First admin is created by
  `npm run create-admin` (reads from CLI prompt/env, never hardcoded).
- **`GET /api/v1/dashboard/stats`**: one aggregate endpoint for the overview cards.
- **`Blog` model dropped** for now: no blog API was requested and no CMS dashboard is wanted; the 5 unique blogs
  go into `siteContent.js`. Easy to add later.
- **`ToastContext`** instead of a toast library; **no chart library** – simple CSS/SVG bars for the few charts.

### 9.2 Key technical choices

| Concern | Choice |
|---|---|
| Tailwind | v4 with `@tailwindcss/vite`; theme tokens in `index.css` `@theme`; class-based dark mode. No `tailwind.config.js`. |
| Animation split | GSAP: hero slide transitions + scroll reveals (`ScrollTrigger`). Framer Motion: page transitions, modals, dropdowns, sidebar, cards. Never both on one element. All respect `prefers-reduced-motion`. |
| Auth token | JWT in an **httpOnly, Secure, SameSite cookie** (not localStorage, so XSS can't steal it). Recommended hosting `api.drpuspaksamal.com` + `drpuspaksamal.com` → same-site, so Safari doesn't block the cookie. `/auth/me` restores the session on reload. |
| Login role check | Body `{ identifier, password, role }`. Server loads the user, verifies bcrypt hash, **then rejects if `user.role !== role`** with the same generic error as a bad password. |
| Authorization | `requireAuth` + `requireRole('admin')` on every `/ai/*` write route and `/users`. Receptionist restrictions are enforced server-side; the frontend only mirrors them. |
| Security middleware | `helmet`, `cors` (origin = `FRONTEND_URL` list from env, credentials on), `express-rate-limit` on login & enquiry, `cookie-parser`, body size limit, central error handler that never leaks stack traces in production. |
| Validation | `express-validator` (one small dependency) on every write route. |
| Patient import | `multer` **memoryStorage** (nothing written to disk) + CSV/XLSX parsing; returns per-row errors. |
| Bulk calling | Frontend sends `{ patientIds, idempotencyKey }`. Express validates ids, checks eligibility (active, valid phone, not already queued/in progress), creates `Call` docs `status:'queued'` with a shared `batchId`, then calls `pythonAgentService.startBulk()`. Duplicate prevention: idempotency key + unique partial index on `{patient, status ∈ queued/processing}` + disabled button while pending. If Python is unavailable, the response says so and calls are marked `failed` with reason `ai_service_unavailable` – never shown as success. |
| Call status | Webhook endpoint (if Python adds it) or polling from Express via `GET /calls/:id`; frontend polls Express only. |
| Recordings | Never expose a raw private URL. `GET /api/v1/calls/:id/recording` streams through Express after auth (or returns a short-lived signed Cloudinary URL). |
| Logging | No patient names/phones/notes in logs; log ids only. |
| Media | Cloudinary for doctor/site images (folder `drpuspak/site/...`) using `f_auto,q_auto,w_…` transformations, lazy-loaded. Hero videos stay in `public/videos` as requested. |
| Testing frameworks | None, per your restrictions. |

### 9.3 Data models (summary)

- **User**: name, email (unique), username (unique, optional), passwordHash, role `admin|receptionist`, isActive, lastLoginAt.
- **Patient**: patientCode (auto, e.g. `PS-000123`), name, phone (E.164, indexed), age, gender, category (ref),
  treatmentCategory, surgery {name, date, notes}, appointmentDate, nextFollowUpDate, lastCallStatus, notes,
  createdBy/updatedBy. Indexes on phone, category, nextFollowUpDate, text index on name/patientCode.
- **FollowUp**: patient, dueDate, type (call/visit), status `pending|done|missed|cancelled`, notes, assignedTo.
- **Call**: patient, batchId, initiatedBy, direction `outbound|inbound`, purpose, status
  `queued|processing|completed|failed|no_answer|cancelled`, pythonCallId, startedAt, endedAt, durationSec,
  urgency, outcome, summary, followUpRecommendation, transcript [{role, text, at}], recording {available, publicId},
  failureReason.
- **KnowledgeBase**: topic, category, question, answer, status `draft|submitted|synced|failed`, pythonRef,
  lastSyncedAt, syncError, createdBy.
- **Category**, **Enquiry** (name, phone, email?, type, preferredContact, message ≤600, consent, status).

### 9.4 Environment variables

Frontend: `VITE_API_URL` only.
Backend: `PORT, NODE_ENV, MONGODB_URI, JWT_SECRET, JWT_EXPIRES_IN, FRONTEND_URL (comma-separated allowed),
COOKIE_DOMAIN, CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET, PYTHON_AGENT_URL,
PYTHON_AGENT_API_KEY, PYTHON_WEBHOOK_SECRET`.

---

## 10. What is blocked on external input

| Item | Waiting for |
|---|---|
| Bulk calling, call status, history, recordings, transcripts, AI training sync | Python endpoints (§6.4) + `PYTHON_AGENT_API_KEY` |
| Live patient chat (staff ↔ patient) | A messaging channel in the Python service (WhatsApp/SMS); today only the AI test chat exists |
| Cloudinary-hosted images | Cloudinary account credentials |
| Hero videos | 4 MP4 files (fallback images used meanwhile) |
| Testimonial videos, publications | Working files/URLs |
| Database | MongoDB Atlas URI (local MongoDB works for development) |
