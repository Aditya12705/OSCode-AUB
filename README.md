# OSCode AUB

The student technology chapter of Amity University Bengaluru. Students can explore events and projects, sign in with Google, complete their profiles, check in with a QR code and join live quizzes.

**[Visit the website](https://oscode-aub.vercel.app)** · [Events](https://oscode-aub.vercel.app/events) · [Live quiz](https://oscode-aub.vercel.app/quiz) · [Admin dashboard](https://oscode-aub.vercel.app/admin)

## Running an event

- **Attendance** — Open [Admin → Attendance](https://oscode-aub.vercel.app/admin/attendance), select the event and display its QR code. Ask students to sign in and complete their profiles before scanning; prior event registration is not required. Confirm the first check-in appears under the selected event.
- **Quizzes** — Create a draft in [Admin → Quizzes](https://oscode-aub.vercel.app/admin/quizzes). Add text or image choices and select the correct answer. Choose **Host quiz** to show the homepage invitation. Start the quiz once; questions run for 60 seconds each, advance automatically, and save the latest answer before the deadline. The final leaderboard appears automatically. Download the leaderboard CSV for prize distribution.
- **Access** — An existing admin can assign roles in [Members](https://oscode-aub.vercel.app/admin/profiles). GitHub collaborator access and website admin roles are managed separately. Keep attendance and leaderboard exports private.

## Development setup

Use Git, Node.js 26, npm and a separate Supabase development project. Clone the repository and open two terminals at its root.

```sh
git clone https://github.com/Aditya12705/OSCode-AUB.git
cd OSCode-AUB
```

### 1. Backend

```sh
cd Backend/node-backend
npm ci
cp .env.example .env.local
```

Fill in the local database, authentication, attendance and Storage settings before running `npm run start:dev`. The [local health endpoint](http://localhost:8080/api/v1/health) should report UP.

For a new development database, review the [Supabase guide](Backend/SUPABASE_DASHBOARD.md), [base schema](Backend/SUPABASE_SETUP.sql), [attendance passes](Backend/ATTENDANCE_PASSES.sql) and [quiz schema](Backend/QUIZ_SETUP.sql) in order. The quiz grants require the `oscode_api` database role. Use the Storage bucket name `OS - Code`.

### 2. Frontend

```sh
cd Frontend/oscode-frontend-main
npm ci
cp .env.example .env.local
```

Set `API_BASE_URL=http://localhost:8080`, `NEXT_PUBLIC_SITE_URL=http://localhost:3000` and the development Supabase public values. Run `npm run dev` and open [localhost:3000](http://localhost:3000).

For Google sign-in, allow `http://localhost:3000/auth/callback` in Supabase. In Google Cloud, use the development project's Supabase callback at `https://<project-ref>.supabase.co/auth/v1/callback`.

Never commit local environment files, tokens or database credentials. Only browser-safe values belong in `NEXT_PUBLIC_*`.

## Contributing and deploying

1. Pull the latest `main`, create a branch and open a pull request for review.
2. Run `npm run build` in each app you changed. For backend changes, also run `npm run typecheck` and `npm test`.
3. Every push or merge to `main` triggers [GitHub Actions](https://github.com/Aditya12705/OSCode-AUB/actions/workflows/vercel-production.yml), including documentation changes. Feature branch pushes do not publish to production.
4. The [workflow](.github/workflows/vercel-production.yml) deploys the NestJS API first, then the Next.js frontend. It checks [API health](https://oscode-aub-api.vercel.app/api/v1/health), events and the homepage. Database SQL changes require a separate migration.
5. If a release breaks production, revert the offending commit on `main` and monitor the new run. Coordinate database recovery separately.

The repository owner manages `VERCEL_TOKEN` in GitHub Actions. The workflow already specifies both Vercel projects. Keep production application settings in the respective Vercel dashboards.
