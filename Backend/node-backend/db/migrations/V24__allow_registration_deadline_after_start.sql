-- The registration deadline is admin-controlled and may fall after the event
-- start (or end) so registration can stay open while the event is running.
-- The old CHECK constraint rejected that; drop it. Safe to run more than once.

ALTER TABLE public.events
  DROP CONSTRAINT IF EXISTS ck_events_registration_deadline;
