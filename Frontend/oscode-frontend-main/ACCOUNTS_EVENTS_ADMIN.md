# Next phase: accounts, events, profile and admin

Start after the Phase 3 fixes are committed. This runs before Phase 4 and Phase 5, and brings the needed parts of Phase 6 forward. `MASTER_PROMPT.md` still applies: stop at the end of each step, show screenshots and wait. This file replaces the earlier rule to leave `/admin` unstyled.

## Step 1: audit first
- Screenshot every `/admin` screen. List each existing feature, the API it calls, and whether it works.
- Check that admin access is enforced on the server, not only by hiding links. Report any gap before doing anything else.
- Check what the existing backend already stores. Reuse it, and tell me what is missing and which environment variables you need.
- Do not delete or change live data without asking.

## Step 2: one profile per person
- The profile holds name, enrollment number, branch, year and college email, plus an optional photo. Sign-up and event registration write to this same record.
- After the first sign-in, ask for any missing details, then return the person to where they were.
- Enrollment number is unique. It and the verified college email can be changed only by an admin.

## Step 3: event registration
- Not signed in: sign in, then come back to the event.
- Profile incomplete: show a form with only the missing fields, and save them to the profile.
- Profile complete: show the saved details and a single "Register" button.
- One registration per person per event. Allow cancelling. Respect capacity and closing date.
- Design the states: open, registered, full, closed and past.

## Step 4: `/profile`
- View and edit details.
- Personal attendance QR.
- Upcoming registrations, with cancel.
- Past events, each marked "Attended" or "Registered, not attended".
- Sign out, and how to request account deletion.

## Step 5: redesign `/admin`
Same logos, colours and type as the site, but built as a working tool: clear tables, a side menu, usable on a phone, and no particle effects, scroll animation or flashlight. Keep every existing feature.
- Overview with real counts.
- Events: create, edit, publish, unpublish, cancel.
- Registrations for each event: search, filter and CSV export.
- Check-in: scan a QR for the chosen event, show name and photo, warn on duplicates, and allow manual check-in by enrollment number.
- Members: search, view, edit.
- Ask before every delete or cancel.

## Step 6: content management
Let admins manage team (including faculty), projects and gallery from `/admin`, with image upload, so no one edits code to update the site. Show me the database changes before applying them.

## Demo event for testing
- Title it "DEMO: Intro to Open Source", dated in the future, and add one past demo event too.
- Show it only when a `NEXT_PUBLIC_DEMO_MODE=true` flag is set on my machine. I preview with a production build, so a development-only check would hide it. It must never appear on the live site.
- Without the backend, demo registration may be simulated and clearly labelled. Do not report it as working until a real registration is saved and still there after signing out and back in.
