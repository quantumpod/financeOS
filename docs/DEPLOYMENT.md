# Deployment Guide

1. Create PostgreSQL, Clerk, Stripe, Plaid, Supabase, and OpenAI projects.
2. Copy `.env.example` to `.env.local` and fill every required key.
3. Install dependencies with `npm install`.
4. Generate Prisma client with `npm run db:generate`.
5. Create the database schema with `npm run db:migrate`.
6. Seed plans and system expense categories with `npm run db:seed`.
7. Start locally with `npm run dev`.
8. Deploy to Vercel from the `financeos-ai` directory.
9. Set the same environment variables in Vercel.
10. Vercel runs `npm run build:vercel`, which validates the environment, applies pending migrations, upserts seed data, and then builds Next.js.
11. Run `npm run validate:env:full` and follow `docs/PRODUCTION_RUNBOOK.md`.

Webhook URLs:

- Clerk: `/api/webhooks/clerk`
- Stripe: `/api/webhooks/stripe`

Scheduled provider sync:

- Plaid sync: `GET /api/cron/plaid-sync` with `Authorization: Bearer $CRON_SECRET`
- Configure the scheduler only after Plaid credentials and `CRON_SECRET` are present.

Required Vercel build command (already configured in `vercel.json`):

```bash
npm run build:vercel
```

Health probes:

- Liveness: `/api/health/live`
- Readiness: `/api/health/ready`

Required post-deploy checks:

- Sign in with Clerk and confirm a personal workspace is created.
- Create an expense and verify dashboard metrics update.
- Generate a report and download CSV, Excel, and PDF.
- Upload a small PDF or image and confirm Supabase Storage receives the file.
- Run Stripe and Clerk webhook test events.

## Mobile deployment

1. In `mobile/`, copy `.env.example` to `.env`.
2. Set `EXPO_PUBLIC_API_URL` to the deployed HTTPS web origin and add the Clerk publishable key.
3. Enable Native API for the application in Clerk and configure the iOS bundle ID and Android package from `mobile/app.json`.
4. Run `npm ci`, `npm run typecheck`, and `npm run export:web`.
5. Link the project with `eas init`, then create development builds with `eas build --profile development --platform all`.
6. Verify authentication, offline expense replay, camera capture, and document upload on physical iOS and Android devices.
7. Create signed production builds with `eas build --profile production --platform all`.

The local API URL must use the computer's LAN address when testing on a physical phone; `localhost` points back to the phone itself.
