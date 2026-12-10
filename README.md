# business-platform-admin

Platform administration console for Pharmacy Stock Intelligence. It is an
independent Next.js app on port `3002` and talks only to `business-platform-api`.

## Setup

```bash
cp .env.example .env.local
npm install
npm run dev
```

`NEXT_PUBLIC_API_BASE_URL` must point at the API origin (default
`http://localhost:3001`). The browser calls `/api/v1/admin/*`; the API must list
this app's origin in `CORS_ORIGINS` (or `APP_ADMIN_URL`).

The first administrator is provisioned from the API repo:

```bash
cd ../business-platform-api
npm run admin:provision -- --email owner@example.com --password 'a-long-password' \
  --name 'Platform Owner' --role SUPER_ADMIN
```

No public platform sign-up exists. Additional administrators are invited from
**Administrators** by a `SUPER_ADMIN`. In development, email one-time codes and
invitation links are printed by the API's `log` email transport.

## Screens

- Dashboard: organisation/user totals, MRR snapshot, plan mix, recent activity.
- Organisations: search, status changes, subscription and override details.
- Users, plans, features, subscriptions, support tickets, announcements, audit log.
- Administrators: invitations, roles and suspension (super admins only).

Navigation and actions are hidden or disabled based on the permissions returned
by `/admin/auth/me`; the API remains the enforcement point.

## Scripts

- `npm run dev` — development server on port 3002.
- `npm run build` — production build.
- `npm run start` — production server on port 3002.
- `npm run typecheck` — TypeScript check.
- `npm run lint` — Next.js lint (requires an ESLint config).
# abstack-space
