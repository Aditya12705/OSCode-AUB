# OSCode frontend

Next.js App Router frontend for the OSCode chapter at Amity University Bengaluru.

## Run locally

1. Copy `.env.example` to `.env.local` in this project root.
2. Set the Supabase project URL and public publishable key, and set the backend URL for the Next.js server:

   ```env
   NEXT_PUBLIC_SUPABASE_URL=https://<project-ref>.supabase.co
   NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_...
   API_BASE_URL=https://oscode-backend-production.up.railway.app
   ```

3. Enable Google in Supabase Dashboard → Authentication → Providers → Google. Keep the Google OAuth client secret in Supabase Dashboard; never put it in this frontend project.
4. In Supabase Dashboard → Authentication → URL Configuration, set the local Site URL to `http://localhost:3000` and allow `http://localhost:3000/auth/callback` as a redirect URL. Use the exact Supabase callback URI shown in the Google provider setup as the authorized redirect URI in Google Cloud.
5. Ensure the backend accepts the Supabase project JWT issuer and audience. Browser requests use a same-origin Next.js proxy, so the backend does not need to allow browser CORS preflights.
6. Restart after changing `.env.local`, then run `npm run dev`.

Only the Supabase URL and publishable key are public client configuration. Do not add a Supabase service-role key to this project.

## Authentication and profile

Google OAuth uses the Supabase SSR PKCE flow. The callback exchanges the authorization code, `src/proxy.ts` refreshes the cookie-backed session, and the shared authenticated API client sends the latest Supabase access token as a bearer token.

The browser calls the same-origin Next.js API proxy, which forwards documented `/api/v1/...` requests to `API_BASE_URL` with the Supabase bearer token. On sign-in, the app first reads `GET /api/v1/users/me`; when the backend responds `403` or `404`, it provisions the authenticated identity with an empty `POST /api/v1/users/me`, refreshes the Supabase session, and repeats the GET to load the user details with the updated JWT. The profile page supports create, read, field-specific updates, academic option selection, and profile-image upload/removal using the documented backend routes. Backend authorization remains authoritative.

## Deploy to Vercel

Import this `oscode-frontend-main` folder as a Next.js project (framework preset: Next.js; no
custom build settings needed). Add these Environment Variables in Vercel:

```env
NEXT_PUBLIC_SUPABASE_URL=https://<project-ref>.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_...
API_BASE_URL=https://<your-backend>.vercel.app
```

`API_BASE_URL` is server-only and is used by the same-origin Next.js proxy route handlers; set
`NEXT_PUBLIC_SUPABASE_STORAGE_PUBLIC_BASE_URL` too if event/profile images are stored in a
separate Supabase Storage public base URL. In Supabase → Authentication → URL Configuration add
the Vercel production domain and `https://<domain>/auth/callback` to the allowed redirect URLs.
Do not expose a Supabase service-role key in this project.

## Checks

```bash
npm run lint
npm run build
```
