# OSCode Amity Bengaluru: Full Website Redesign

You are the creative director and lead front-end engineer on this project. Redesign this repository's website into a launch-ready, memorable site for the OSCode student chapter at Amity University Bengaluru. The current UI reads as a generic AI-generated template. Replace the visual layer completely.

## 0. Rules that apply to every phase
- Work in a new git branch `redesign`. Never delete or break existing routes, auth, data models, APIs or forms. Sign in and Join must keep working.
- Never invent events, people, photos, stats, partners or links. Put all copy and data in one typed content file, and mark anything missing as `TODO:`. Hide empty sections in production.
- Check which skills are installed (front-end design, Three.js, animation, testing) and use the relevant ones. If one conflicts with this brief, this brief wins.
- Keep `PROGRESS.md` updated with what is done, what is next and open questions. Read it at the start of each session.
- After each phase, run the build, screenshot the pages at 360x800, 390x844, 768x1024, 1440x900 and 1920x1080 (use Playwright if possible), fix what looks wrong, then stop and show me.

## 1. References
- `./reference/current/`: screenshots of the current site, kept only to show what to avoid.
- `./reference/official/`: screenshots and logo from the official OSCode site (https://www.oscode.co.in). Take brand colours and logo usage from these. If the folder is empty, ask me for them before choosing final colours.
- We are a chapter of OSCode: clearly related to the parent brand, with our own personality. Do not copy the official site's layout.

## 2. Nothing visual or written carries over
The current site is AI-generated skeleton code. Do not reuse, restyle or reinterpret its content: the robot mascot and its 3D model, the topic pills, the lanyard member card, the coloured squares, the "Learn / Build / Compete / Connect" list, the layout, gradients, fonts and copy. Delete those components and assets. Keep only the official OSCode and Amity logos and the working functionality (routes, auth, data, APIs, forms).

## 3. Banned
Purple-to-blue gradient backgrounds, glass effects on everything, random decorative squares or blobs, rows of identical rounded cards, emoji as icons, huge empty screens with one sentence, and filler words like "empower", "elevate", "unleash".

## 4. Creative direction: "Your first commit"
The whole site is a living git graph. One glowing branch line starts in the hero, runs down the page, forks into sections and merges at the Join button. A bright commit node travels along it, showing where the visitor is. Scrolling feels like moving through the club's history, and joining is your first commit.

- Base: near-black ink `#07090F`. Contrast sections: warm paper `#F2F1EC`. Primary: OSCode cyan (start with `#5CC8FF`, then match the logo). Signal lime `#DFFF63` only for primary actions. Coral only for game hazards and alerts.
- Type: Clash Display for headlines, General Sans for body, JetBrains Mono for labels, dates and commit hashes. Self-host and subset them; check licences.
- Texture: fine grid, subtle grain, crisp 1px lines, real photos. Depth comes from 3D and layout, not shadows.
- Voice: short, direct, student to student. Hero line: "Your first commit starts here."

## 5. Page structure
1. **Boot intro**: under 1.5 s, a terminal line compiles into the logo. Skippable, once per session, never blocks content loading.
2. **Hero (Three.js)**: particles assemble into the OSCode keyhole mark. They scatter from the pointer and burst on tap. On scroll, the camera passes through the keyhole and the particles stream into the branch line. Headline and both buttons are real HTML, readable before 3D loads. Show the next upcoming event as a small chip.
3. **What we do**: one branch for each thing the chapter actually does, drawing itself on scroll. Each opens to show a real activity, photo or project. Ask me for the list; hide the section until there is one.
4. **Events**: upcoming first, with date, venue, countdown and register button. Past events as a commit log that expands to photos.
5. **Projects**: cards showing builders, stack and repo link. Hover or tap previews the project.
6. **Team**: interactive contributor graph; each node is a person with photo, role and GitHub. Provide a plain list view too.
7. **Gallery**: draggable, momentum-based photo wall with a lightbox.
8. **Arcade**: the game (section 6).
9. **Join**: visitor types their name and it appears live as a new commit on the graph, with a hash and date. "Download my commit" exports a 1080x1350 PNG for sharing. Then the join button.
10. **Footer**: all branches merge into `main`, followed by chapter links, official OSCode link, socials, code of conduct.

Restyle the About, Events, Team, Projects, Gallery, Sign in and Join routes with the same system.

## 6. Game: "Merge Rush"
A Three.js endless runner, also at its own `/play` route.
- The player is a glowing commit node racing along three git branches. Collect commits (+10), dodge bugs and "merge conflict" walls. A "Code Review" pickup gives a one-hit shield. Speed ramps up; a normal run lasts 45 to 90 seconds.
- Controls: arrows or A/D on desktop, swipe or large on-screen buttons on mobile. Pause button, auto-pause when the tab is hidden, sound off by default.
- Game over screen: score, best, instant retry, "Add my score to my commit image", and Join.
- Store high scores in localStorage. Add a public leaderboard only if a backend exists, with server-side checks, rate limiting and a name filter. Ask me first.
- Load only when the visitor presses Play.

## 7. Responsive
Design mobile first; most visitors will open the link on phones. Mobile gets its own composition, not a shrunk desktop: keyhole scene above or behind the headline, full-screen menu, vertical git graph, lighter particle count, tap in place of hover. Touch targets 44px or more, use `dvh`, no horizontal scroll, and 3D must never trap page scrolling.

## 8. Tech and performance
- Audit first and stay on the existing framework. If it is React, use React Three Fiber, drei, GSAP ScrollTrigger and Lenis.
- Generate the 3D in code (particles, lines, simple geometry). Compress any textures. Keep 3D assets under 2 MB on first view.
- Lazy load all 3D. Cap pixel ratio at 2 on desktop and 1.5 on mobile. Stop rendering when off screen. Dispose of resources on unmount.
- Targets on mid-range mobile: LCP under 2.5 s, CLS under 0.1, smooth scrolling, Lighthouse 85+ performance and 95+ accessibility.
- No WebGL, weak device or `prefers-reduced-motion`: show a static poster and simple fades. All content stays usable.
- Keyboard navigation, visible focus, alt text, AA contrast. Add page titles, meta description, Open Graph image (for WhatsApp previews), favicon, sitemap and a custom 404 ("merge conflict").

## 9. Phases (stop after each for my approval)
1. **Audit and plan**: stack, routes, assets, what stays, what goes, missing content. Write `DESIGN.md` and wireframes for mobile and desktop. No UI code yet.
2. **Design system and layout**: tokens, type, nav, footer, all sections static and responsive. It must already look good without any 3D.
3. **Hero and motion**: Three.js scene, git line, scroll choreography.
4. **Interactive pieces**: contributor graph, gallery, commit image.
5. **Merge Rush**.
6. **Launch QA**: test every link, form and sign-in flow, Chrome and Safari including iOS, performance and accessibility checks, remove console errors, list every remaining `TODO:`.

Before calling any phase done, critique your own screenshots as a harsh design judge: "Would this be mistaken for a template?" If yes, say why and fix it.

Start with Phase 1 now.