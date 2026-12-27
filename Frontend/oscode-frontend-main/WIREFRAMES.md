# Architecture Plan & Wireframes (Updated to match `HANDOFF.md`)

> **Order of authority:** `HANDOFF.md`, then `OSCODE_REDESIGN.md`, then this file.
> **Cancelled and staying cancelled:** robot mascot, topic pills, lanyard/member card, the old four pillars (`Learn / Build / Compete / Connect`), and the giant footer wordmark.

## 1. Route & Feature Architecture

| Route | Purpose | Visibility / Data Rules |
|---|---|---|
| `/` | Short overview: Hero, What the chapter is, Next event, Team preview, Game preview with top scores, Join | Each block links to its dedicated page and does not repeat the page's content. Team preview hides in production while empty; shows labelled dev placeholder in development. |
| `/about` | Chapter overview, story, campus meetup schedule | Hides `TODO:` story/schedule blocks while undefined. |
| `/events` & `/events/[eventId]` | Live event calendar, detail, registration, inline profile completion, QR check-in | Pulls live from `/api/events`. Existing users with missing required fields must complete them before registering/checking in. |
| `/team` | Member cards: photo, name, role, GitHub, LinkedIn, Instagram (only provided links shown) | Hidden (404 + nav/footer links omitted) in production while `siteData.team` is empty; labelled placeholder in development. |
| `/projects` | Student project cards (builders, stack, repo link) | Hidden (404 + nav/footer links omitted) in production while `siteData.projects` is empty; labelled placeholder in development. |
| `/gallery` | Chapter photo wall + lightbox | Hidden (404 + nav/footer links omitted) in production while `siteData.gallery` is empty; labelled placeholder in development. |
| `/play` | Merge Rush 3-branch runner (`main`, `feat`, `fix`) with glowing commit node player + public leaderboard | Account-saved scores (name + score only). Dev sample scores in development only; never fake in production. |
| `/join` | Commit image generator (1080×1350 PNG) + Google OAuth / `/profile` CTA + data collection notice | Redirects `/joinus` -> `/join`. |
| `/signin` | Google OAuth PKCE sign-in with internal-only `next` redirect + data collection notice | Preserves Supabase PKCE flow. |
| `/profile` | Personal "My QR" panel + required profile fields (name, enrollment number, college email, phone, branch/course, year, optional photo) + completion banner | Production requires auth; development shows labelled preview when Supabase env is unconfigured. |
| `/admin/*` | Existing admin workspace left visually unchanged; `/admin/attendance` adds personal QR scan panel (camera + token input, shows name + photo only) | Keeps existing event-session QR flow working until personal QR backend ships. |
| `/404` | `"404 · Merge conflict"` terminal diff page | Handled by `src/app/not-found.tsx`. |

---

## 2. Wireframes (Mobile & Desktop)

### 2.1 Homepage `/` — Mobile (`360x800` / `390x844`)

```
+---------------------------------------+
| [OSCode] | [Amity]    [Join us] [===] |  <- 64px solid #07090F bar, 1px #1E2638 bottom
+---------------------------------------+
|  o  origin/amity-blr                  |  <- Vertical git rail at x=20px (#5CC8FF)
|  |  Student chapter · Amity Bengaluru |
|  |  +------------------------------+  |
|  |  |   Keyhole Stage (Phase 3 3D) |  |  <- Static poster fallback, touch-action: pan-y
|  |  +------------------------------+  |
|  |  Your first commit starts here.    |  <- Clash Display, real HTML before 3D loads
|  |  [ Join OSCode -> ] [ See events ] |  <- #DFFF63 primary CTA (>=44px)
+--|--[ 1px divider ]-------------------+
|  about (#F2F1EC Warm Paper)           |  <- Short chapter statement + [About the chapter ->]
+---------------------------------------+
|  next event (#07090F)                 |  <- Live next event or honest empty state + [All events ->]
+---------------------------------------+
|  team (#F2F1EC)                       |  <- 3-member preview (dev placeholder in dev; hidden in prod if empty) + [Meet the team ->]
+---------------------------------------+
|  arcade: Merge Rush (#07090F)         |  <- Rules + [Play Merge Rush -> /play] + Top scores (name & score only)
+---------------------------------------+
|  join (#F2F1EC)                       |  <- "Make your first commit." + [Join OSCode -> /join] [Sign in]
+---------------------------------------+
|  [OSCode] | [Amity]                   |  <- Compact footer (#F2F1EC, dark badges, no giant wordmark)
|  Chapter · Participate · OSCode       |
+---------------------------------------+
```

### 2.2 Homepage `/` — Desktop (`1440x900` / `1920x1080`)

```
+----------------------------------------------------------------------------------+
| [OSCode] | [Amity]        About  Events  Play  (Team/Projects/Gallery if set)  Sign in [Join us] |
+----------------------------------------------------------------------------------+
|  o  origin/amity-blr                                                             |
|  |  Your first commit starts here.     +--------------------------------------+  |
|  |  Student technology chapter...      | Keyhole Stage (Phase 3 Three.js)     |  |
|  |  [ Join OSCode -> ] [ See events ]  +--------------------------------------+  |
+----------------------------------------------------------------------------------+
|  ABOUT (#F2F1EC)   Statement (8 cols)              Body + [About the chapter ->] |
+----------------------------------------------------------------------------------+
|  NEXT EVENT (#07090F)   Next upcoming event card + [All events ->]               |
+----------------------------------------------------------------------------------+
|  TEAM (#F2F1EC)   3-card preview (hidden in prod if empty) + [Meet the team ->]  |
+----------------------------------------------------------------------------------+
|  ARCADE (#07090F)   Merge Rush summary + rules + [Play ->]  |  Top scores (5)    |
+----------------------------------------------------------------------------------+
|  JOIN (#F2F1EC)   "Make your first commit."                 [Join OSCode ->] [Sign in] |
+----------------------------------------------------------------------------------+
|  FOOTER (#F2F1EC)   [OSCode] | [Amity]   Chapter   Participate   OSCode          |
+----------------------------------------------------------------------------------+
```

### 2.3 Key Sub-Pages

- **`/play` (Merge Rush):** `PageHeader` + `ArcadeSection` with 3-branch track schematic (`main / feat / fix`, **glowing commit node** player, commits `+10`, Code Review shield, bugs/conflicts), desktop & mobile controls, and public leaderboard (name + score only; dev sample in dev only).
- **`/profile`:** `PageHeader` with avatar & academic chips -> `"My attendance QR"` panel (random replaceable token; dev preview in dev, plain note in prod until backend ships) -> `"What we collect and why"` notice -> completion alert if required fields missing -> form with full name, enrollment number, college email, phone number, course, department, specialization, academic year, optional photo, and sticky save bar.
- **`/admin/attendance`:** Existing admin layout preserved; adds `"Personal QR check-in"` panel (camera scanner + token input, displays student name and photo only after scan).
