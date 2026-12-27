# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

- **Primary users:** Students at Amity University Bengaluru (first-year explorers through senior builders) arriving on mobile phones (QR posters, WhatsApp links, campus word-of-mouth) and laptops to discover OSCode, attend events, build projects, and join the chapter.
- **Secondary users:** Chapter leads and event administrators managing member profiles, events, speakers, registrations, and live QR attendance check-ins via `/admin`.

## Product Purpose

OSCode Amity Bengaluru is the student-led open-source and technology chapter at Amity University Bengaluru, affiliated with the parent OSCode community (`https://www.oscode.co.in`). The site introduces the chapter, showcases real student work and events, lets students register and check in to events with QR tokens, lets visitors create and download a personalized commit image, and connects students to Google OAuth sign-in and profile onboarding.

## Positioning

A chapter of OSCode with its own campus identity: built around the metaphor **"Your first commit"** — scrolling through the site moves along a living git branch from curiosity to first contribution.

## Operating Context

- **Frontend:** Next.js 16.5.3 App Router (`cacheComponents: true`, `partialPrefetching: true`), React 19.3.1, TypeScript, Tailwind CSS 4.3.3.
- **Auth & Backend:** Supabase SSR PKCE Google OAuth (`/auth/callback`, `src/proxy.ts`) + same-origin Next.js API proxy (`/api/v1/*`, `/api/events/*`, `/api/attendance/*`, `/api/admin/*`) forwarding bearer tokens to `API_BASE_URL` (Railway backend).
- **Mobile-first reality:** Most campus visitors open shared links on phones; touch targets must be >= 44px, 3D canvases must never trap vertical scroll, and low-end/reduced-motion devices must receive full content without WebGL.
- **Authority:** `HANDOFF.md` overrides earlier design docs (`OSCODE_REDESIGN.md`, `DESIGN.md`, `WIREFRAMES.md`). Cancelled items (robot, topic pills, lanyard/member card, old four pillars, giant footer wordmark) stay removed.

## Capabilities and Constraints

- **Preserved working flows (non-negotiable):**
  - Google OAuth sign-in (`/signin`, navbar sign-in, `/auth/callback`) and session refresh (`src/proxy.ts`).
  - Member profile creation, field-level updates, cascading academic options (course -> department -> specialization, academic year), and avatar upload/removal (`/profile`).
  - Public event listing (`/events`), event detail (`/events/[eventId]`), registration/cancellation, inline profile completion, and live camera QR attendance check-in (`@zxing/browser`).
  - Protected admin workspace (`/admin`, `/admin/profiles`, `/admin/events`, `/admin/registrations`, `/admin/attendance`) with rotating 12-second QR session generation (`qrcode.react`).
- **Strict honesty rule:** Never invent events, people, photos, stats, partners, or links. All copy and structured data live in one typed content file with missing items marked `TODO:`; empty sections **and their nav and footer links** hide in production.
- **Locked decisions (`HANDOFF.md`):**
  - Palette locked (`#07090F`, `#F2F1EC`, `#5CC8FF` tokenized for easy swap, `#DFFF63`, `#FF5A4F`).
  - Amity University Bengaluru logo stays in both header and footer.
  - `/` is a short overview linking to `/about`, `/events`, `/team`, `/projects`, `/gallery`, `/play`, `/join`, `/profile`. Empty pages hide in production and show labelled placeholders in development.
  - Merge Rush uses a glowing commit node (not a robot) and account-saved scores with a public leaderboard (name and score only; dev sample in development only).
  - Required account fields: name, enrollment number, branch, year, college email; existing users with missing fields must complete them; sign-up states what is collected and why.
  - Personal attendance QR on `/profile` + admin scan screen on `/admin/attendance` (rest of `/admin/*` stays visually unchanged).
  - Any sign-in `next` redirect accepts internal paths only.
  - Missing content (`TODO:`): socials, email, Code of Conduct, team, projects, gallery photos (none supplied yet).

## Brand Commitments

- **Parent brand:** OSCode (`https://www.oscode.co.in`), logo in `reference/official/OSCode Logo with Text 2.png` and `public/brand/oscode-logo.png`.
- **Campus co-brand:** Amity University Bengaluru (`public/brand/amity-logo.png`).
- **Signature interactive element:** Downloadable commit image (name, hash, date, 1080×1350 PNG).
- **Voice:** Short, direct, student-to-student. Hero headline: `"Your first commit starts here."`

## Evidence on Hand

- `public/brand/oscode-logo.png` & `reference/official/OSCode Logo with Text 2.png` (OSCode keyhole mark + wordmark in sky cyan and black).
- `public/brand/amity-logo.png` (Amity University Bengaluru crest + white wordmark).
- `src/content/site-data.ts` (chapter name, university name, events, join copy; empty sections marked `TODO:`).
- Live backend APIs for events, registrations, attendance, profiles, and academic options.
- **Absences (do not fabricate):** No official OSCode website screenshots in `./reference/official/`, no team roster, no project entries, no gallery photos, no social URLs, no contact email, no Code of Conduct text.

## Product Principles

1. **Real data or hidden:** Every visible event, project, person, photo, and link comes from the backend or the single typed content file; empty sections stay hidden in production.
2. **Content before WebGL:** Headlines, navigation, events, and forms render immediately as semantic HTML; 3D and physics lazy-load progressively and degrade cleanly.
3. **Mobile-first ergonomics:** Phone layouts are composed specifically for vertical thumb navigation, never shrunk desktop grids.
4. **Zero broken contracts:** Existing routes, auth flows, API proxies, and admin tools remain intact across every phase.

## Accessibility & Inclusion

- WCAG AA contrast across dark (`#07090F`) and warm paper (`#F2F1EC`) surfaces.
- Full keyboard navigation, visible focus rings, skip-to-content link, semantic landmarks, and descriptive alt text.
- `prefers-reduced-motion` and no-WebGL fallbacks render static posters and simple fades with full functionality.
- Minimum 44x44px touch targets on all interactive controls.
