# Supabase setup for OSCode

## 1. Run database SQL

Open **Supabase Dashboard -> SQL Editor**, run [SUPABASE_SETUP.sql](./SUPABASE_SETUP.sql), and verify that no errors are returned.

This creates:

- users and role tables
- automatic `USER` role provisioning on Google sign-in
- courses, departments, specializations and academic years
- profiles
- events, registrations, speakers and hosts
- attendance sessions and records
- team members
- gallery
- projects
- public `OS - Code` Storage bucket

## 2. Enable Google authentication

In **Authentication -> Providers -> Google**:

1. Enable Google.
2. Add the Google OAuth Client ID.
3. Add the Google OAuth Client Secret.

In **Authentication -> URL Configuration**:

- Local Site URL: `http://localhost:3000`
- Local redirect: `http://localhost:3000/auth/callback`
- Production Site URL: `https://<your-vercel-domain>`
- Production redirect: `https://<your-vercel-domain>/auth/callback`

Also add the Supabase callback URL shown by the provider to the Google OAuth authorized redirect URIs.

## 3. Create Storage S3 credentials

In **Storage -> S3** or the Supabase project API settings:

1. Create S3 credentials for the project.
2. Keep bucket name exactly `OS - Code`.
3. Keep bucket public enabled.

The backend uses these environment variables:

```env
SUPABASE_S3_ENDPOINT=https://<project-ref>.storage.supabase.co/storage/v1/s3
SUPABASE_S3_REGION=<region>
SUPABASE_S3_ACCESS_KEY=<s3-access-key>
SUPABASE_S3_SECRET_KEY=<s3-secret-key>
SUPABASE_STORAGE_BUCKET=OS - Code
SUPABASE_PUBLIC_BASE_URL=https://<project-ref>.supabase.co/storage/v1/object/public
```

## 4. Database environment variables

Use the transaction pooler for Vercel production and the direct connection for local debugging:

```env
# Local, direct port
DATABASE_URL=jdbc:postgresql://aws-0-<region>.pooler.supabase.com:5432/postgres?sslmode=require

# Vercel, transaction pooler
DATABASE_URL=jdbc:postgresql://aws-0-<region>.pooler.supabase.com:6543/postgres?sslmode=require

DATABASE_USERNAME=postgres.<project-ref>
DATABASE_PASSWORD=<database-password>
DB_POOL_MAX=1

SUPABASE_ISSUER_URI=https://<project-ref>.supabase.co/auth/v1
SUPABASE_JWKS_URI=https://<project-ref>.supabase.co/auth/v1/.well-known/jwks.json
SUPABASE_JWT_AUDIENCE=authenticated
APP_ATTENDANCE_SIGNING_SECRET=<base64-secret-at-least-32-decoded-bytes>
```

Generate a new attendance signing secret with:

```powershell
[Convert]::ToBase64String([Security.Cryptography.RandomNumberGenerator]::GetBytes(32))
```

## 5. Frontend environment variables

Local:

```env
NEXT_PUBLIC_SUPABASE_URL=https://<project-ref>.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=<publishable-key>
NEXT_PUBLIC_SUPABASE_STORAGE_PUBLIC_BASE_URL=https://<project-ref>.supabase.co/storage/v1/object/public
API_BASE_URL=http://localhost:8080
NEXT_PUBLIC_SITE_URL=http://localhost:3000
```

Vercel:

```env
NEXT_PUBLIC_SUPABASE_URL=https://<project-ref>.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=<publishable-key>
NEXT_PUBLIC_SUPABASE_STORAGE_PUBLIC_BASE_URL=https://<project-ref>.supabase.co/storage/v1/object/public
API_BASE_URL=https://<backend-domain>
NEXT_PUBLIC_SITE_URL=https://<frontend-domain>
```

Do not put database passwords, S3 secret keys, service-role keys, or attendance secrets in the frontend.

## 6. Assign your first administrator

Sign in once with Google, then find your email in `public.users` or open `/admin/profiles`.

SQL method:

```sql
INSERT INTO public.users_roles (user_id, role_id)
SELECT u.id, r.role_id
FROM public.users u
CROSS JOIN public.roles r
WHERE u.email = 'your-email@example.com'
  AND r.role_name = 'ADMIN'
ON CONFLICT DO NOTHING;
```

Sign out and sign in again after assigning the role.
