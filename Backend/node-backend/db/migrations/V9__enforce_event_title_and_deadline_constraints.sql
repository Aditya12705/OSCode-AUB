ALTER TABLE public.events
    ALTER COLUMN registration_deadline SET NOT NULL;

ALTER TABLE public.events
    ADD CONSTRAINT uq_events_title UNIQUE (title);
