# OSCode Amity Bengaluru — Progress

Last updated: 2026-12-26
Branch: `redesign`
Latest commit: `2df42a6 Complete Phase 3 fixes: hero dimming, 404, join flow, team state, readability`

## 1. Project at a glance
- Next.js **16.5.3** App Router, React 19, TypeScript, Tailwind CSS 4.
- Three.js r187 for the 404 keyhole scene; ASCII matrix canvas for the home hero.
- GSAP 3.13 (`ScrollTrigger`, `SplitText`, `Draggable`, `MotionPathPlugin`),
  Lenis 1.3 for smooth scroll, Framer Motion for reveals.
- Supabase Google OAuth + same-origin API proxy to the external backend.
- Local preview: `http://localhost:3000` (`next start`, production build).
- `npm run lint` and `npm run build` pass.

## 2. Current state
- **Phase 2 (frontend core) — done** and committed.
- **Phase 3 (hero motion and scroll animation) — done** and committed.
- **Backend not built yet**; sign-in, registration, QR check-in and live events
  are untested because `.env.local` has no Supabase keys and the external API
  is not reachable.
- Development-only placeholders exist for team slots and past events; production
  never invents people, events, photos or numbers.

## 3. Home page current flow
`/` is a scroll-driven slide experience, in order:

1. **Hero** — full-viewport, black, ASCII matrix logo background (characters
   assemble on load, scatter from pointer/touch, pause offscreen and during
   scroll), bright cyan-blue logo cells, dimmed centre behind the headline,
   chapter kicker (`OSCODE • AMITY UNIVERSITY BENGALURU`), bright subhead,
   `Join OSCode` capsule, `Scroll to explore` cue, soft cursor flashlight.
   Sticky, scales into the logo and slides the headline away on scroll.
2. **Horizontal intro** — GSAP `ScrollTrigger` + `SplitText` pinned section
   between hero and events: giant serif line scrubs sideways while characters
   scatter and settle.
3. **Events** — sticky layered slide. Next event + past events marquee
   (right-to-left, pauses on hover/scroll). Hovering a past event opens a
   popup with title, date, description and `View event`.
4. **Team** — GSAP seamless-loop gallery: portrait cards fan horizontally as
   you scroll, support pointer drag and Prev/Next buttons; includes team slots,
   faculty coordinator and faculty advisor. Loop is internal; page scroll is not
   trapped.
5. **Explore** — pinned horizontal panels section (desktop), stacked cards on
   phones. Shows only the pages not already covered above: `About`, `Projects`,
   `Gallery` and `Merge Rush`.
6. **Join** — full-viewport join-the-community slide; the home flow ends here.

## 4. Site-wide features
- **Navigation** (`src/components/navigation.tsx`): shared across public
  pages, transparent, OSCode logo left, centered links + Sign in/Join capsule
  (or Profile/My QR/Sign out), Amity logo right, hides on scroll down, solid
  black when scrolled. Mobile menu is a full-screen opaque overlay with brand
  watermark, chapter label, tagline and bottom actions.
- **Footer** (`src/components/footer.tsx`): both logos, page links, Official
  OSCode, Privacy.
- **Pages**: `/about`, `/events` (Upcoming / Past split), `/team`, `/projects`,
  `/gallery`, `/play`, `/join`, `/signin`, `/profile`, `/privacy`, `/admin/*`,
  custom 404. Empty content pages show designed coming-soon states.
- **Motion**: Lenis desktop smooth scroll (`lerp: 0.08`,
  `wheelMultiplier: 1`), no scroll-snap plugin, GSAP `ScrollTrigger` synced to
  Lenis, reveal animations via progressive-enhancement IntersectionObserver,
  page fade transitions, button press feedback, cursor flashlight on hero and
  404 only.
- **Reduced motion**: disables Lenis, pinning, reveals, matrix animation,
  marquee loop and page transitions; content stays visible.
- **404**: dark page with Three.js keyhole monument, flashlight, `Back home`
  button fixed to readable bone color.
- **Admin**: styling untouched except the personal-QR admin scan panel.

## 5. Content and data (`src/content/site-data.ts`)
- Single typed content source. Empty items remain marked `TODO:`.
- Added `siteData.faculty.coordinator` and `siteData.faculty.advisor`
  (undefined until real names are provided).
- Team cards show placeholder `Profile slot` cards only in development. In
  production with no real people, `/` and `/team` show one tidy "Team
  announcement coming soon" state. `/team` uses the same gallery design as the
  home page and includes faculty coordinator and advisor when populated.
- `/join` now asks visitors to sign in with Google first; the profile form and
  QR appear only after authentication.
- Past events use live API data; dev-only sample cards appear when no past
  events exist. Production never fakes events.
- Phone number removed from sign-up and privacy notices.
- Copy marked `DRAFT:` still needs chapter-lead approval.

## 6. Known limitations / blockers
- Supabase URL + publishable key missing in `.env.local` → sign-in and profile
  flows untested.
- Backend missing: personal QR endpoints, college-email validation, signed-in
  leaderboard, rate limits (see `BACKEND.md`).
- Exact Amity college email domain still unconfirmed.
- Real team members, projects, gallery photos, socials, contact email and code
  of conduct still needed.
- Events API unreachable in local preview → Events slide shows error/empty
  states; this is expected until backend is connected.
- Motion video recording is not set up (Playwright ffmpeg binary unavailable).
- `/admin` has placeholder/test data that should be reviewed by the chapter
  lead; do not delete live data without asking.

## 7. Quality checks / screenshots
- `npm run lint` — pass (single existing `no-page-custom-font` warning).
- `npm run build` — pass.
- Phase 3 final screenshots (35 files, 390×844 and 1440×900):
  `qa-screenshots/phase-3-final/` + `report.json`;
  **0 page errors, 0 horizontal overflow** at capture time.
- Screenshot harness pattern: Playwright from
  `/Users/peeyushrampal/Downloads/Kitsv2/node_modules/playwright` with
  `chromium_headless_shell-1260`.

## 8. Docs order of authority
1. `MASTER_PROMPT.md` — latest phase workflow and quality bar.
2. `ACCOUNTS_EVENTS_ADMIN.md` — next phase: accounts, events, admin.
3. `VISUAL_DIRECTION.md` — visual rules.
4. `HANDOFF.md` — features/data rules.
5. `OSCODE_REDESIGN.md` — original brief.
6. `BACKEND.md` — required APIs.
7. `PROGRESS.md` (this file).
8. `DESIGN.md`, `WIREFRAMES.md`, `PRODUCT.md` — older/superseded.

## 9. Next phases
0. **Accounts, events, profile and admin** (`ACCOUNTS_EVENTS_ADMIN.md`) —
   Step 1 audit first, then Step 2 one profile per person, etc.
1. **Phase 4** — community features: GitHub contributor graph, gallery viewer
   with swipe/keyboard, commit image on `/join`.
2. **Phase 5** — playable Merge Rush with touch/keyboard, effects, sound off
   by default, leaderboard.
3. **Phase 6** — backend per `BACKEND.md`, env vars, college email enforcement,
   QR tokens, secure scores.
4. **Phase 7** — launch QA, real-device testing, Lighthouse, metadata, sitemap.

Stop and show screenshots after each reviewable step.
