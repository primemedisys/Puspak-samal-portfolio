# Enhancement – Inspection Findings & Implementation Plan

Started 2026-11-25. Scope: public website redesign + portfolio CMS in the doctor dashboard, keeping the AI voice-agent
dashboard and Express/Python integration working. Earlier build history: `README.md`, `PHASE1_FINDINGS.md`.

## 1. What exists today (inspected)

| Area | State |
|---|---|
| Frontend | React 19 + Vite 8 + Tailwind v4 (`@theme` in `src/index.css`), Framer Motion, GSAP + ScrollTrigger, Lucide, Axios, Context (Auth/Theme/Toast). Two fonts (Plus Jakarta Sans + Instrument Serif), light/dark mode on the public site. |
| Public content | **Hard-coded** in `src/data/siteContent.js`, `clinics.js` (12 clinics + 5 special services), `blogs.js` (5 posts). Verified from the old site (see PHASE1_FINDINGS). |
| Hero | Video card on the right side (`HeroSlider.jsx`), slides in `src/config/heroSlides.js`, no videos in `public/videos` yet → posters. |
| Media | Bundled images in `src/assets/images`, `config/media.js` swaps to Cloudinary URLs after `npm run upload:media`. |
| Backend | Express 5, Mongoose 9, JWT cookie auth, roles admin/receptionist (server-enforced), patients, categories (patient), follow-ups, calls, AI knowledge, chat (Python `/chat/*`), enquiries (public form), Cloudinary config + upload script, Python integration with capability detection. |
| Dashboard | `/admin/*` and `/reception/*`; nav in `config/dashboardNav.js`; layout `dashboard/layouts/DashboardLayout.jsx`. |
| Python | Unchanged; only `/health` and `/chat/*` exist. Outbound calling etc. still wait on the Python team. |
| Missing for this brief | Content models + CMS, media upload API, public chatbot, booking-by-WhatsApp, patient-education pages, testimonial-video carousel, compact white design, single font, navbar/hero redesign, smooth scrolling. |

## 2. Decisions (no invented content)

1. **Content moves to MongoDB.** The verified content in `src/data/*` becomes a one-time seed (`backend/src/data/portfolioSeed.js`)
   inserted on first start when the collections are empty; the frontend data files are deleted and the public site reads the API.
2. **Images** are stored as references: `site:<file>` (bundled, already-optimised website image – Cloudinary if mapped) or an
   `https://res.cloudinary.com/...` URL from the dashboard upload. Videos: `/videos/...`, Cloudinary/https file URLs, or YouTube links.
3. **Unknown facts stay empty and hidden**: consultation fees, review ratings/dates, YouTube views/dates, publications,
   testimonial videos. Cards show "Contact the clinic for fee details" instead of a fee.
4. **Public site is light-only** (white background); the dashboard keeps its light/dark toggle. One font: **Inter**.
5. **Clinic names** kept as verified: "Ortho Spine Care" and "KIMS Super Speciality Hospital" (editable in the dashboard).
6. **Smooth scrolling**: GSAP ScrollSmoother (ships with `gsap`, no new dependency), desktop pointer only, off for reduced motion;
   fixed elements and dialogs live outside the smooth wrapper (portals).
7. **Public chatbot** uses the existing Python `/chat/*` endpoints through new rate-limited Express routes. The visitor gives
   name + phone (Python identifies callers by phone) and consents; conversations appear in staff Live Chat as "Website".
   If Python is not configured the widget says so and offers call/WhatsApp – no canned AI replies.
8. **Booking**: modal → validates → opens WhatsApp with an encoded request **and** stores an enquiry via the existing API
   (shows in the dashboard). Never says "confirmed".
9. **Blog categories = patient-education categories** (one taxonomy). Initial: Spine, Knee, Hip, Trauma, Arthroscopy,
   Osteoporosis, seeded with the old site's clinic/spine text; FAQs empty until the doctor adds them.
10. **Navigation**: Home, About, Patient Education, Testimonials, Blogs, Contact, Login + Book Appointment.
    `/expertise` redirects to `/services`; existing URLs keep working.

## 3. Backend additions

Models: `Blog`, `EducationCategory`, `EducationArticle`, `Testimonial`, `TestimonialVideo`, `Award`, `Publication`,
`ClinicalService` (group `clinic` | `care`), `Clinic`, `PortfolioSettings` (singleton: profile, contact, social, hero slides,
YouTube videos, education/training timeline, philosophy, why-choose). `Enquiry` gains subject, clinic, preferred date/time.
`ChatConversation` gains `source` (staff | website) and a hashed visitor token.

API (`/api/v1`): public GET returns published items only; writes require admin (`requireAuth` + `requireRole('admin')`).
`/portfolio` (one aggregated public payload), `/portfolio/settings`, `/portfolio/hero`, `/blogs`, `/education/categories`,
`/education/articles`, `/testimonials`, `/testimonial-videos`, `/awards`, `/publications`, `/clinical-services`, `/clinics`,
each with `/manage` (admin list incl. drafts), `POST /`, `PUT /:id`, `DELETE /:id`; `/media` (admin Cloudinary upload);
`/public-chat` (status/start/message/end).

## 4. Status (2026-11-25)

Implemented: phases 1–5 and 7 (code), phase 6 changes (module switcher, website chats in Live Chat, enquiry details).
Verified so far: backend CMS API test 72/72 (permissions, validation, consent, drafts, slugs, settings, media,
enquiries, public chat without Python); production build of the frontend passes. Browser/visual checks and the
regression suites for the AI dashboard still to run (test servers were stopped by the system for low memory).

## 5. Phases

1. Inspection ✅ (this file)
2. Design system – Inter, white public theme, compact tokens, `card-hover`, glass, buttons
3. Public redesign – navbar + progress, full-background video hero (typing, dots, controls), floating social/call/WhatsApp/chat,
   about preview, expertise rail, clinic booking cards + modal, YouTube, care rail, feedback rail, video testimonials, blogs, contact, footer
4. About page + service detail + patient education pages
5. Backend CMS + dashboard Portfolio module
6. AI dashboard regression (module switcher, website chats in Live Chat)
7. Animation/scroll pass (ScrollSmoother, ScrollTrigger reveals, video visibility manager)
8. Final review (build, API tests, browser sweep, permissions)

## 6. UI/UX phase 2 (2026-12-22)

Supersedes decision 4: the public website now supports **light and dark** (saved in `localStorage.theme`, follows the
system until chosen). One accent per card via `.tone-*` classes; no mixed-colour gradients on cards.
Navbar is a floating pill; Login moved to the footer. Hero video paths stay configurable only in the dashboard.
Education and training are one newest-first timeline.

Forgot password: `POST /auth/forgot-password` and `/auth/reset-password` (hashed single-use token, 30 minutes),
sent with `nodemailer`. **Needs `SMTP_*` in `backend/.env`** (see `.env.example`); without it the page says it is not set up.

Verified: production build; 18/18 auth checks on a throwaway database with a local mail sink; headless-browser pass of
home/about/contact/education/login in light and dark, plus phone width. Not verified: real SMTP delivery, the real
Python chat service, hero video playback (no video files), patient video testimonials (none published).

## 7. Homepage hero + static galleries (2026-12-24)

Hero: all doctor information on the left (square photo), right side clear except the social flower (moved from the left edge).
New static sections between Comprehensive Care and Patient Feedback: `ImageGallerySection` (config `src/data/imageGallery.js`,
files in `public/gallery/`) and `VideoGallerySection` (config `src/data/videoGallery.js`, files in `public/videos/gallery/`).
These two are frontend-only by request (an exception to "content lives in MongoDB"). The dashboard-managed video
testimonials section is kept and now follows the written feedback.

Verified in headless Edge (light/dark, 390/820/1366 px) with temporary test clips. Open: real hero videos
(`public/videos/hero-slide-1..4.mp4`), real gallery videos, more photos.

## 8. Reference-style hero (2026-12-24, supersedes the hero in §7)

Matches dr-nimai-charan.vercel.app: info on the left (badge, name, specialisations, degree, hospital, intro, buttons,
OPD from the clinic records), floating circular portrait top right, "Follow" panel bottom right, current slide's
topic/caption/link as the bottom band. The floating social button is hidden while the homepage hero is on screen.
Public-site palette (#2563EB, navy #102C46) is scoped to `body:has([data-site])`; the dashboard is unchanged.

## 9. Homepage sections round (2026-12-24)

Page width 87%. Redesigned: About preview, clinic cards (photo panel from `Clinic.image`, new dashboard field), five care
cards in one row, five-layer image carousel, three-position video carousel, slightly larger video/blog cards, star
display (only real ratings). Hero, contact, footer and About page files untouched.

Video carousel sources: `src/data/videoGallery.js` + published dashboard video testimonials; while both are empty, the
dashboard's YouTube videos. The homepage no longer renders the separate video-testimonials section (still on /testimonials).
YouTube is driven by postMessage because the CSP in `vercel.json` blocks external scripts.

Open: clinic/hospital photos, patient ratings, real hero videos, confirmation of any DG Shipping medical-certification role.

## 10. Intro, static hero, chat guide (2026-12-24)

- `IntroLoader.jsx`: GSAP opening screen, once per browser session, skipped for reduced motion.
- Hero content is fixed in `doctor-portfolio/src/data/heroContent.js` (by request, so it survives a backend outage);
  dashboard edits no longer change the hero. The same values are the offline fallback for booking/call/social.
- Chat: built-in keyword guide (`src/data/orthoGuide.js`, not AI) with emergency detection; the Python AI chat is still
  used when `/public-chat/status` reports it available. Answer texts need the doctor's review.
## 11. Phone layout (2026-12-24)

Phone-only rules (`max-sm`/`max-md`): compact hero (buttons after OPD, follow panel below), tighter sections, two-column care cards and footer links, no floating share button.
