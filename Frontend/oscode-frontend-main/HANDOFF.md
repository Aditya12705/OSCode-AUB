# Handoff: OSCode Amity Bengaluru website

**Order of authority:** this file, then `OSCODE_REDESIGN.md`, then the other docs. Update the others to match this one.

## Current state
- Branch `redesign`. Checkpoint `2bb4679`, fix commit `d649bff`. Lint and build pass.
- Untested: live events, sign-in, registration, QR check-in (Supabase env missing).
- Cancelled and staying cancelled: robot, topic pills, lanyard/member card, the old four pillars, giant footer wordmark.
- Marked `DRAFT:` copy still needs my approval.

## New requirements
These replace earlier decisions (single long homepage, hidden game, `localStorage`-only scores).

### Separate pages
- `/` is a short overview: hero, what the chapter is, next event, team preview, game preview with top scores, join. Each block links to its page and does not repeat the page's content.
- `/about`, `/events`, `/team`, `/projects`, `/gallery`, `/play`, `/join`, `/profile`.
- In production, hide a page and its links while it has no real content. In development, show labelled placeholders so I can review the layout.

### Team
- Each member: photo, name, role, GitHub, LinkedIn, Instagram (show only the ones provided).
- Data lives in the content file. Add a fill-in example. Never invent people.

### Game: "Merge Rush" (restore it)
- Restore the preview and `/play` from checkpoint `2bb4679`. The player is a glowing commit node, not a robot.
- Top scorers may get rewards, so scores are saved to accounts with a public leaderboard showing name and score only.

### Account
- Required: name, enrollment number, branch, year, college email.
- Check what the profile form and backend already have before adding fields.
- Existing users with missing fields must complete them.

### Attendance QR
- Each account gets a personal QR, shown on `/profile`.
- An admin scans it for a chosen event. Keep the existing check-in flow until this works.
- Add the admin scan screen without restyling the rest of `/admin`.

## Order of work
Stop after each step and show me mobile and desktop screenshots.
1. **Phase 2 frontend:** split the pages, rebuild the homepage, team page, sign-up fields, "My QR" screen, restore the game page.
2. **Phase 3:** hero Three.js and motion.
3. **Phase 4:** contributor graph, gallery, commit image.
4. **Phase 5:** the playable game and leaderboard screen.
5. **Backend**, then launch QA.

Until the backend exists, use mock data in development only. Production must never show fake scores or a fake QR.

## Write `BACKEND.md` as you go
List each API the frontend needs. It must cover:
- College email domain enforced on the server. Ask me for the exact domain.
- Enrollment number unique per account.
- QR holds a random, replaceable token, no personal details. After a scan the admin sees name and photo, to catch shared screenshots. One attendance per person per event.
- Scores only from signed-in users. The server issues each run, rejects impossible or repeated scores and rate limits. Admins can remove scores.
- Enrollment numbers and emails are never public. Sign-up says what is collected and why.
