ALTER TABLE public.users
    ADD COLUMN email_id VARCHAR(50),
    ADD COLUMN status VARCHAR(255);

UPDATE public.users AS app_user
SET email_id = auth_user.email,
    status = 'ACTIVE'
FROM auth.users AS auth_user
WHERE auth_user.id = app_user.id;

ALTER TABLE public.users
    ALTER COLUMN email_id SET NOT NULL,
    ALTER COLUMN status SET NOT NULL,
    ALTER COLUMN role TYPE VARCHAR(15);

ALTER TABLE public.users
    ADD CONSTRAINT uk_users_email_id UNIQUE (email_id);
