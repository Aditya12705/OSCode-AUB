# Event pages: redesign and registration

Run after Step 2 (one profile per person) is committed. This replaces Step 3 of `ACCOUNTS_EVENTS_ADMIN.md`.

Scope: `/events` and the single event page. Leave the landing page, `/admin` and the backend as they are. The database is live: do not create, edit or delete records without asking.

## Before you design
- Read the event API and list the fields it returns. Design around those. Hide anything that has no data. Never invent seats, speakers, schedules or counts.
- Use your MCPs and design skills.
- Keep the site's identity: black, cyan #00C9FF, Cormorant Garamond headings, sans body, official logos, cursor flashlight, smooth scroll.
- The problem to solve is that these pages look generic. No grid of identical cards, gradient blobs, glass panels, emoji or decorative icon tiles. Hierarchy comes from type size, spacing and thin rules.

## `/events`
- The next event leads the page: very large date, title, time, venue, a live countdown and one button.
- Other upcoming events are wide rows, not cards: date block on the left, title and venue in the middle, status on the right. The whole row is clickable.
- Past events are a quieter, compact list grouped by month.
- It must look deliberate with 0, 1 or 30 events. With none, say so and link to Join.
- Events without a cover image get artwork generated from the OSCode logo as characters or dots, like the landing page, varied by event ID.

## Single event page
- Desktop: content on the left (title, cover, about, venue). A registration panel on the right stays in view while scrolling.
- Phone: one column, with date and venue above the fold and a Register button fixed at the bottom.
- Actions: add to calendar, open venue in maps, share or copy link.
- Never show a button that does nothing.

## Registration
- Signed out: sign in, then return to this event.
- Profile incomplete: ask only for the missing fields, in the same panel.
- Profile complete: show the saved details and one "Register" button.
- One registration per person per event. No double submits.
- After registering, the panel becomes a ticket: event, date, venue, the person's name and enrollment number. Add a QR only if the backend issues a real attendance token.
- Design every state: open, registering, registered, full, closed, past, cancelled and failed.
- Cancel, capacity and closing date: build them only if the backend supports them. List what it lacks.

## Motion
- Content eases in on scroll. The title moves smoothly from the list into the event page.
- Animation never delays reading or tapping. Respect reduced motion.

## Quality
- Loading placeholders match the real layout. After 10 seconds or a failure, show an error with a retry button.
- Check 390, 768 and 1440 px widths, a very long title, a one-line description, a missing image, keyboard use and text contrast.
- To show each state, use local demo fixtures behind `NEXT_PUBLIC_DEMO_MODE`, with no database writes. Turn the flag off afterwards.

## Stop here
Commit, then send phone and desktop screenshots of the list, the event page and every registration state, plus the list of anything the backend is missing. Wait for my review.
