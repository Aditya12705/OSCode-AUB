# oscode-backend (Node.js)

NestJS + TypeScript port of the Java/Spring Boot backend, using the existing Supabase
PostgreSQL database (Prisma 7) and Supabase Storage.

## Requirements

- Node.js 26 (current LTS; ESM project)
- A Supabase test project (PostgreSQL + Storage) and its credentials

## Setup

```sh
cd node-backend
npm ci
cp .env.example .env.local   # or use the repo-level .env.local / secrets.env
npm run prisma:generate
```

Environment files (`.env.local`, `secrets.env`) are uncommitted and ignored by git and Docker.
The loader accepts JDBC URLs (`jdbc:postgresql://...`) in `DATABASE_URL` and overrides the
username/password from `DATABASE_USERNAME`/`DATABASE_PASSWORD` when present.

Required variables are listed in `.env.example`; key ones: `DATABASE_URL`,
`DATABASE_USERNAME`, `DATABASE_PASSWORD`, Supabase JWT settings (`SUPABASE_ISSUER_URI`,
`SUPABASE_JWKS_URI`, `SUPABASE_JWT_AUDIENCE`), `APP_ATTENDANCE_SIGNING_SECRET`, and the
Supabase Storage settings.

## Scripts

| Script | Purpose |
| --- | --- |
| `npm run start` / `start:dev` | Run the app (port `PORT`, default 8080) |
| `npm run build` | Generate the Prisma client and compile to `dist/` |
| `npm run typecheck` | TypeScript type check |
| `npm run lint` | ESLint |
| `npm test` | Jest unit tests |
| `npm run test:e2e` | Jest + Supertest end-to-end tests (needs the test DB env) |

## Run locally

```sh
cd node-backend
npm ci
cp .env.example .env.local   # fill in Supabase DB, JWT, Storage, signing secret
npm run start:dev            # http://localhost:8080 (health: /api/v1/health)
```

The Next.js frontend proxies `/api/*` to this server, so point the frontend's `API_BASE_URL`
at `http://localhost:8080` for local development.

## Deploy to Vercel (serverless)

The repo includes `vercel.json` and `api/index.js`; set the Vercel project Root Directory to
`node-backend` (or this folder if standalone).

1. In Vercel Project Settings → Environment Variables, copy every required variable from
   `.env.example` (at minimum `DATABASE_URL`, the Supabase JWT settings,
   `APP_ATTENDANCE_SIGNING_SECRET`, and the Storage/S3 settings).
2. Use the Supabase **transaction pooler** connection string for `DATABASE_URL`
   (host `...pooler.supabase.com`, port `6543`) and keep `DB_POOL_MAX=1` (or `2`) so
   200 concurrent users fan out across warm functions without exhausting Postgres connections.
   Direct port `5432` connections are not safe under serverless concurrency.
3. Set `CORS_ORIGINS` only if browsers call the backend directly (comma-separated origins).
   With the Next.js proxy on Vercel this can stay empty.
4. Leave `APP_MULTIPART_MAX_FILE_SIZE`/`APP_MULTIPART_MAX_REQUEST_SIZE` at or below incident
   limits (Vercel caps request bodies at ~4.5 MB). The app already validates images at 500 KB.
5. Build command is `npm run build` (`prisma generate && nest build`) and the catch-all route
   is rewritten to `api/index.js`. Verify `GET /api/v1/health` returns `{ "status": "UP" }`.

The attendance-token rotation scheduler is disabled automatically on Vercel (`VERCEL` is set);
`POST/GET .../attendance/session` rotates expired tokens on demand when the admin session
screen polls them, so no background worker is required. For long-lived servers the in-process
scheduler still runs every second.

## API

Routes match the Java backend, including the Team Members endpoints. SQL migrations live in
`db/migrations/`. Health: `GET /api/v1/health`.

## Docker

```sh
docker build -t oscode-backend-node node-backend
docker run --rm -p 8080:8080 --env-file .env.local oscode-backend-node
```

The container runs as the unprivileged `node` user and exposes port 8080 with a health check
against `/api/v1/health`.

## Tests

Unit tests cover error formatting, validation, JWT/JWKS verification, auth route policy,
timestamps, image validation, QR tokens and the rotation scheduler. End-to-end tests use the
configured test Supabase database and clean up the rows they create. Never point these tests at a
production database.
