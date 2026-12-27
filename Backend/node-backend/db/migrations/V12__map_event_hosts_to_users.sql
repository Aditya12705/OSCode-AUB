DO $migration$
BEGIN
    IF EXISTS (
        SELECT 1
        FROM public.events e
        WHERE e.hosted_by IS NOT NULL
          AND NOT EXISTS (
              SELECT 1
              FROM public.users u
              WHERE lower(u.id::text) = lower(btrim(e.hosted_by))
          )
    ) THEN
        RAISE EXCEPTION
            'Cannot migrate hosted_by: every existing value must be an existing users.id UUID';
    END IF;
END;
$migration$;

CREATE TABLE public.event_hosts (
    event_id BIGINT NOT NULL,
    user_id UUID NOT NULL,
    CONSTRAINT pk_event_hosts PRIMARY KEY (event_id, user_id),
    CONSTRAINT fk_event_hosts_event
        FOREIGN KEY (event_id) REFERENCES public.events (event_id) ON DELETE CASCADE,
    CONSTRAINT fk_event_hosts_user
        FOREIGN KEY (user_id) REFERENCES public.users (id)
);

INSERT INTO public.event_hosts (event_id, user_id)
SELECT e.event_id, u.id
FROM public.events e
JOIN public.users u
  ON lower(u.id::text) = lower(btrim(e.hosted_by))
WHERE e.hosted_by IS NOT NULL;

CREATE INDEX idx_event_hosts_user_id ON public.event_hosts (user_id);

ALTER TABLE public.events
    DROP COLUMN hosted_by;
