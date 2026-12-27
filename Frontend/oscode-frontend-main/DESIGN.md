---
name: OSCode Amity Bengaluru
description: Living git-graph design system for the OSCode student chapter at Amity University Bengaluru.
colors:
  ink-void: "#07090F"
  ink-surface: "#0D111A"
  ink-elevated: "#131926"
  paper-warm: "#F2F1EC"
  paper-raised: "#FAF9F5"
  oscode-cyan: "#5CC8FF"
  oscode-cyan-deep: "#0B74B8"
  signal-lime: "#DFFF63"
  hazard-coral: "#FF5A4F"
  text-on-dark: "#F2F1EC"
  text-muted-dark: "#9AA4B8"
  text-on-light: "#07090F"
  text-muted-light: "#4B5568"
  hairline-dark: "#1E2638"
  hairline-light: "#D8D6CE"
typography:
  display:
    fontFamily: "Clash Display, system-ui, sans-serif"
    fontSize: "clamp(2.75rem, 1.2rem + 5.5vw, 6rem)"
    fontWeight: 600
    lineHeight: 0.95
    letterSpacing: "-0.035em"
  headline:
    fontFamily: "Clash Display, system-ui, sans-serif"
    fontSize: "clamp(2rem, 1.1rem + 3vw, 3.75rem)"
    fontWeight: 600
    lineHeight: 1.02
    letterSpacing: "-0.03em"
  title:
    fontFamily: "Clash Display, system-ui, sans-serif"
    fontSize: "clamp(1.25rem, 1.05rem + 0.8vw, 1.75rem)"
    fontWeight: 600
    lineHeight: 1.15
    letterSpacing: "-0.02em"
  body:
    fontFamily: "General Sans, system-ui, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.6
    letterSpacing: "0em"
  label:
    fontFamily: "JetBrains Mono, ui-monospace, monospace"
    fontSize: "0.75rem"
    fontWeight: 500
    lineHeight: 1.4
    letterSpacing: "0.06em"
rounded:
  none: "0px"
  xs: "4px"
  sm: "8px"
  md: "12px"
  lg: "16px"
  pill: "9999px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "16px"
  lg: "24px"
  xl: "40px"
  2xl: "64px"
  3xl: "96px"
components:
  button-primary:
    backgroundColor: "{colors.signal-lime}"
    textColor: "{colors.ink-void}"
    rounded: "{rounded.pill}"
    padding: "14px 24px"
  button-primary-hover:
    backgroundColor: "{colors.paper-warm}"
    textColor: "{colors.ink-void}"
  button-secondary-dark:
    backgroundColor: "transparent"
    textColor: "{colors.text-on-dark}"
    rounded: "{rounded.pill}"
    padding: "14px 24px"
  button-secondary-light:
    backgroundColor: "transparent"
    textColor: "{colors.text-on-light}"
    rounded: "{rounded.pill}"
    padding: "14px 24px"
  commit-card-dark:
    backgroundColor: "{colors.ink-surface}"
    textColor: "{colors.text-on-dark}"
    rounded: "{rounded.md}"
    padding: "24px"
  commit-card-light:
    backgroundColor: "{colors.paper-raised}"
    textColor: "{colors.text-on-light}"
    rounded: "{rounded.md}"
    padding: "24px"
  input-field:
    backgroundColor: "{colors.ink-surface}"
    textColor: "{colors.text-on-dark}"
    rounded: "{rounded.sm}"
    padding: "12px 16px"
---

# Design System: OSCode Amity Bengaluru

> **Palette Status:** Locked for redesign. All colors live as CSS custom properties in `src/app/globals.css` (`@theme`) and mirrored in `src/lib/tokens.ts` so `--color-cyan` (`#5CC8FF`) can be swapped in one place later.

## Overview

**Creative North Star: "Your first commit"**

The site uses a living git-graph visual language across dedicated pages. A luminous cyan branch line anchors the hero and sub-pages, events read as commits, team members show real contributor links, and joining is making your first commit.

This system explicitly replaces the incumbent purple-to-blue gradient, smoked-glassmorphism, floating decorative blobs, and uniform rounded-2xl card aesthetic. Depth comes from 3D geometry, crisp 1px structural hairlines, fine drafting grids, subtle film grain, and real photography — never from drop shadows or blurred glass panels.

**Cancelled and staying cancelled:** robot mascot, topic pills, lanyard/member card, the old four pillars (`Learn / Build / Compete / Connect`), and the giant footer wordmark.

**Key Characteristics:**
- **Continuous git spine:** A 1px–2px cyan branch rail (`#5CC8FF`) anchors layout alignment on both mobile (left-edge vertical rail) and desktop.
- **High-contrast polarity shifts:** Deep near-black ink (`#07090F`) for technical, 3D, and interactive stages alternating cleanly with warm paper (`#F2F1EC`) for editorial reading, events, and forms.
- **Strict accent discipline:** OSCode cyan (`#5CC8FF`) owns the brand mark, branch lines, and active graph nodes; signal lime (`#DFFF63`) is reserved strictly for primary actions; coral (`#FF5A4F`) is reserved strictly for Merge Rush hazards, destructive actions, and validation alerts.
- **Student-to-student voice:** Short, direct, concrete copy with zero filler ("empower", "elevate", "unleash" are banned).
- **Split pages + short overview homepage:** `/` is a short overview (hero, what the chapter is, next event, team preview, game preview with top scores, join) where each block links to its dedicated page (`/about`, `/events`, `/team`, `/projects`, `/gallery`, `/play`, `/join`, `/profile`) without repeating the page's content. Empty pages and their links are hidden in production and show clearly labelled placeholders in development.

## Colors

A disciplined dark-ink and warm-paper system anchored by OSCode cyan, with signal lime strictly gated to primary actions and coral strictly gated to hazards and alerts.

### Primary
- **OSCode Cyan** (`#5CC8FF`, tokenized as `--color-cyan` for easy future swap): Brand mark, living git branch line, active commit nodes, cursor particle highlights, and focus indicators on dark surfaces.
- **OSCode Cyan Deep** (`#0B74B8`): Accessible cyan text/link/focus accent on warm paper (`#F2F1EC` / `#FAF9F5`) where `#5CC8FF` lacks AA contrast.

### Secondary
- **Signal Lime** (`#DFFF63`): Reserved exclusively for primary CTAs (`Join OSCode`, `Register`, `Play Merge Rush`, `Download my card`, `Save profile`) and active primary action states. Never used as decorative background fills or card borders.

### Tertiary (Semantic / Hazard Only)
- **Hazard Coral** (`#FF5A4F`): Reserved exclusively for Merge Rush bugs/merge-conflict walls, form validation errors, destructive actions (cancel/delete), and disabled/cancelled status indicators.

### Neutral
- **Ink Void** (`#07090F`): Primary dark canvas background (Hero, Boot intro, What we do stage, Team graph, Arcade, Join, Sign in).
- **Ink Surface** (`#0D111A`): Elevated dark panel surface separated by 1px `#1E2638` hairlines (no drop shadows).
- **Ink Elevated** (`#131926`): Interactive hover/selected dark surface and code/commit log rows.
- **Warm Paper** (`#F2F1EC`): High-contrast editorial section ground (Events, Projects, Profile form body, About narrative, Footer).
- **Paper Raised** (`#FAF9F5`): Card and input surface on Warm Paper, separated by 1px `#D8D6CE` hairlines.
- **Text on Dark** (`#F2F1EC`) & **Muted Dark** (`#9AA4B8`, >= 7:1 on `#07090F`).
- **Text on Light** (`#07090F`) & **Muted Light** (`#4B5568`, >= 7:1 on `#F2F1EC`).

### Named Rules
**The Lime Action Rule.** Signal lime (`#DFFF63`) appears only on primary conversion actions and active primary controls. If an element is not a primary action, it cannot be lime.

**The Coral Hazard Rule.** Coral (`#FF5A4F`) appears only on game hazards, errors, and destructive states. Never use coral for decorative badges or category tags.

**The No-Gradient-Backdrop Rule.** Backgrounds are flat `#07090F`, `#0D111A`, `#F2F1EC`, or `#FAF9F5` with optional 1px drafting grid and subtle grain. Purple-to-blue gradients and radial glow blobs are banned.

## Typography

**Display Font:** `Clash Display` (self-hosted subset `.woff2`, Indian Type Foundry / Fontshare Free License) — sharp geometric display voice with tight tracking for headlines and section titles.
**Body Font:** `General Sans` (self-hosted subset `.woff2`, Indian Type Foundry / Fontshare Free License) — clean, legible humanist-grotesque for student-facing copy, descriptions, and forms.
**Label / Mono Font:** `JetBrains Mono` (self-hosted subset `.woff2`, SIL OFL 1.1) — strictly for commit hashes, branch names (`main`, `feat/learn`), dates, timestamps, event counts, and technical metadata.

### Hierarchy
- **Display** (`600`, `clamp(2.75rem, 1.2rem + 5.5vw, 6rem)`, line-height `0.95`, tracking `-0.035em`): Hero H1 (`"Your first commit starts here."`) and page titles.
- **Headline** (`600`, `clamp(2rem, 1.1rem + 3vw, 3.75rem)`, line-height `1.02`, tracking `-0.03em`): Section headings (`Next event`, `Team`, `Merge Rush`, `Make your first commit.`).
- **Title** (`600`, `clamp(1.25rem, 1.05rem + 0.8vw, 1.75rem)`, line-height `1.15`, tracking `-0.02em`): Event titles, project names, branch titles, card headings.
- **Body** (`400`/`500`, `1rem`–`1.125rem`, line-height `1.6`, measure `60ch`–`68ch`): Descriptions, event details, form labels, about copy.
- **Label / Mono** (`500`, `0.75rem`–`0.8125rem`, line-height `1.4`, tracking `0.06em`, `tabular-nums`): Commit hashes (`a1b2c3d`), branch refs (`origin/amity-blr`), dates, countdowns, scores.

## Layout

- **Container:** Max width `84rem` (`1344px`), centered, with `16px` (`1rem`) side gutters on mobile (`360px`–`639px`) and `40px` (`2.5rem`) on tablet/desktop (`>= 640px`).
- **Breakpoints:** Mobile-first (`360px`, `390px`), Tablet (`768px`), Desktop (`1024px`, `1440px`, `1920px`).
- **Git Spine Grid:**
  - **Mobile (`< 768px`):** Vertical 24px left gutter rail carrying the continuous 2px cyan branch line (`left: 20px`), with commit nodes (`10px` circles) aligned to section headers and expandable branch cards indented cleanly to the right.
  - **Desktop (`>= 768px`):** 12-column asymmetric grid anchored by a continuous vertical/curved SVG git spine along column 1 (or transitioning smoothly between hero right-stage and section left-rail), and merging into the Join commit stage.
- **Viewport & Scroll Safety:** Use `min-h-dvh` (never `100vh` traps), zero horizontal overflow (`overflow-x: clip` on page wrapper, never breaking sticky elements), and `touch-action: pan-y` on all 3D canvases so WebGL never traps mobile page scrolling.
- **Spacing Rhythm:** Generous vertical breathing room (`64px`–`96px` mobile, `96px`–`144px` desktop) with more space above headings than below them.

## Elevation & Depth

**Flat Structural Layering + Real 3D Depth (No Drop Shadows).**
- In-flow cards, panels, and navigation bars use **zero drop shadows** (`box-shadow: none`). Separation comes from surface polarity (`#07090F` vs `#0D111A`, `#F2F1EC` vs `#FAF9F5`) and crisp `1px` solid borders (`#1E2638` on dark, `#D8D6CE` on light).
- **Surface Texture:**
  - **Drafting Grid:** Subtle `32px × 32px` `1px` grid lines at `4%` opacity on dark technical stages (Hero, What we do, Arcade, Team graph).
  - **Film Grain:** Subtle SVG fractal noise overlay at `4%–6%` opacity on `#07090F` surfaces.
- **True Depth:** Reserved for Three.js scenes (Hero keyhole, Merge Rush runner) and modal/lightbox overlays (`bg-[#07090F]/92` backdrop without heavy glass blur).

## Shapes

- **Sharp-to-Technical Radius Scale:** Replaces uniform `rounded-2xl` / `rounded-[2.5rem]` blobs with crisp architectural geometry:
  - `0px` (`rounded-none`): Full-bleed section transitions (clean 1px horizontal rule dividers instead of overlapping rounded-t-[2.5rem] sheets).
  - `8px` (`rounded-sm`): Inputs, code/commit log rows, terminal boot frame, event date stamps.
  - `12px` (`rounded-md`): Content cards (events, projects, team nodes, gallery frames).
  - `16px` (`rounded-lg`): Arcade viewport frame.
  - `9999px` (`rounded-full`): Primary/secondary action buttons, commit node dots, status chips.
- **1px Hairline Rules:** Section headers, commit log rows, and metadata tables use crisp `1px` borders and monospace branch connectors (`├──`, `└──`, or SVG orthogonal/bezier git paths).

## Components

- **Top Navigation Bar:** Solid/opaque `#07090F/95` bar with a crisp `1px` bottom border (`#1E2638`) — **no smoked glass pill**. Left: OSCode keyhole mark + wordmark + divider + Amity University Bengaluru logo (`public/brand/amity-logo.png`, compact on narrow mobile, full on desktop). Center/Right: `About`, `Events`, `Play`, plus `Team`, `Projects`, `Gallery` **only when populated in `src/content/site-data.ts`** (hidden when empty in production), `Sign in` / `Profile` + `Admin` (when authorized), and `Join us` (`#DFFF63` pill). Mobile (`< 1024px`): full-screen `100dvh` menu drawer with `>= 44px` touch targets and vertical git-branch link list.
- **Boot Intro:** `< 1.5s` terminal compile sequence (`$ git init oscode-amity-blr` -> compiles into OSCode keyhole mark), `sessionStorage`-gated (once per session), instant `Skip` button (`>= 44px`), `aria-hidden` / non-blocking so real hero HTML is already mounted underneath. Skipped immediately under `prefers-reduced-motion`.
- **Primary Button:** Signal lime (`#DFFF63`) fill, `#07090F` bold text, `min-h-11` (`44px`) or `min-h-12` (`48px`), pill radius, crisp hover shift to `#F2F1EC`, visible `2px` `#5CC8FF` focus ring with `3px` offset.
- **Secondary Button:** `1px` border (`#1E2638` / `#F2F1EC/30` on dark, `#07090F/25` on light), transparent fill, pill radius, `min-h-11`.
- **Team Member Card:** Photo (or initial fallback), name, role, and only the provided links among GitHub, LinkedIn, and Instagram (`>= 44px` touch targets).
- **Commit Image (`/join`):** Live commit preview (`name`, deterministic 7-char hash, date) and a `"Download my commit"` export at 1080×1350 PNG.
- **Merge Rush (`/play` & `/` preview):** Three-branch runner (`main`, `feat`, `fix`) where the player is a **glowing commit node** (not a robot). Public leaderboard shows name and score only (account-backed in production; dev sample in development only).
- **Personal Attendance QR (`/profile` & `/admin/attendance`):** Each account gets a personal QR holding a random, replaceable token (no personal details) shown on `/profile` (dev preview only until backend ships). Admins scan it on `/admin/attendance` for a chosen event and see name and photo only.
- **Footer:** Compact full-width `#F2F1EC` warm paper close with `1px` top border, OSCode + Amity University Bengaluru co-branding, chapter links (hiding empty sections), official OSCode link (`https://www.oscode.co.in`), socials/email/Code of Conduct (hidden when empty). No giant wordmark.
- **Admin Workspace (`/admin/*`):** Left visually unchanged for launch; personal QR scan panel added to `/admin/attendance` matching existing admin styling.

## Do's and Don'ts

### Do:
- **Do** keep all copy, links, team members, projects, and gallery items in one typed content file (`src/content/site-data.ts`) with missing items marked `TODO:`, and hide empty sections **and their nav and footer links** in production.
- **Do** preserve every existing route, Supabase auth flow (accepting internal paths only for `next` redirects), API proxy, registration flow, QR attendance scanner, and `/admin` workspace (left visually unchanged for launch).
- **Do** lazy-load all Three.js bundles , cap DPR (`[1, 2]` desktop, `[1, 1.5]` mobile), pause rendering off-screen, and dispose geometries/materials/textures on unmount.
- **Do** provide static posters, plain list views (Team), and reduced-motion fallbacks so every feature works without WebGL.
- **Do** enforce `>= 44px` touch targets and `100dvh` mobile layouts with zero horizontal scroll.

### Don't:
- **Don't** use purple-to-blue gradients, smoked glassmorphism cards, floating decorative blobs, uniform `rounded-2xl` card grids, emoji as icons, or empty placeholder screens.
- **Don't** use filler copy ("empower", "elevate", "unleash", "seamless", "next-gen").
- **Don't** invent events, people, photos, stats, partners, or social links.
- **Don't** use signal lime (`#DFFF63`) for non-action decoration or coral (`#FF5A4F`) outside hazards, errors, and destructive actions.
- **Don't** let 3D canvases capture vertical touch scrolling on mobile.
