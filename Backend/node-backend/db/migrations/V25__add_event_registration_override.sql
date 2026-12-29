-- Lets an admin keep registration open past the deadline (until they turn the
-- override off or the capacity fills). Safe to run more than once.

ALTER TABLE public.events
  ADD COLUMN IF NOT EXISTS registration_override boolean NOT NULL DEFAULT false;
