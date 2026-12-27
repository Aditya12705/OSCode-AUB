# Visual direction: "The Keyhole"

This file overrides `DESIGN.md`, `OSCODE_REDESIGN.md` and `HANDOFF.md` on anything visual. Features, pages and data rules in `HANDOFF.md` still apply.

Look at `reference/style/` first. Borrow the **qualities** of those designs: cinematic darkness, one strong subject, sculpted light, layered depth, huge type, open space. Do not copy their images, compositions or branding.

## What is wrong now
It looks like a developer dashboard: grid backgrounds, bordered boxes, alternating dark and cream stripes, terminal labels and a flat logo in a card.

## Palette
- Void `#050506`, surface `#0C0C0E`, bone `#EDEAE3`, ash `#8A8781`
- OSCode cyan `#5CC8FF` used as **light** (rim light, glow, particles, focus), not as large fills
- Coral only for errors and game hazards
- Primary button: solid bone with black text. Secondary: thin bone outline
- Remove cream sections, lime, the drafting grid and coloured gradient backgrounds. Depth comes from light falloff, vignette, fog and fine grain

## Type
- Display: Cormorant Garamond, light or regular, very large. Short titles in widely spaced capitals
- Body: General Sans. Monospace only for the game HUD and commit hashes
- Remove the `git log` style labels and the vertical branch rail

## Hero centrepiece (built in Three.js)
- The OSCode keyhole mark extruded into a tall monument of dark stone or brushed metal, standing in a black void
- One hard cyan rim light, one soft warm-white key light, low fog
- Small glowing commit particles drift around it and react to the pointer or touch
- The cursor is a flashlight (see below)
- The camera shifts gently with the pointer; on scroll it moves through the keyhole
- Headline "Your first commit starts here." layered in depth, partly behind the monument, always readable
- Few words. Navigation is light spaced capitals with no bar or boxes

## Cursor flashlight (hero and 404)
- The scene sits in near darkness, and a soft-edged beam follows the pointer, revealing the stone texture, edges and particles
- In the 3D scene, use a real spotlight so shadows and highlights move with it. For flat layers, use a radial mask
- Ease the movement slightly so it feels held in the hand
- Headline, navigation and buttons stay readable without the beam
- Touch: the beam follows a finger drag without blocking scroll, and drifts slowly on its own when idle
- Keyboard focus moves the beam to the focused item
- Reduced motion: no tracking, just a fixed, well-lit scene
- Never use it on forms, profile, sign-in, the game or admin

## 404
Giant "404" with the keyhole monument standing in for the zero, drifting particles, one line of text and a "Back home" outline button.

## Other pages
Same dark world, one focal element per page, no card grids.
- Events: editorial rows with very large date numerals and thin rules
- Team: large monochrome portraits that gain colour on hover or tap
- Gallery: full-bleed photos
- Play: the game is the page; show the title once

## Mobile and performance
Compose for phones separately: monument on top, headline below, fewer particles. 3D must not trap scrolling. Lazy load it, keep text readable before it loads, and use a still render of the monument for reduced motion or no WebGL.

## Do this first: a look test
Build **only** the home hero and the 404 page. Screenshot both at 390x844 and 1440x900, compare them honestly with `reference/style/`, improve them once, then stop for my approval. Do not restyle other pages yet.

## Also fix
- One QA screenshot is completely blank. Find the route and fix it, and make the QA script fail on blank pages.
- Events stay on a loading skeleton when the backend is unreachable. Show an error state after a timeout.
- About has an empty band above the footer. Play repeats its title and description.
