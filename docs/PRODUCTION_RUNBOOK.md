# Production Runbook

## 1. Release gates

Run these checks before every production deployment:

```bash
npm ci
npm run validate:env
npm run validate:env:full
npm run typecheck
npm run lint
npm test
npm audit --omit=dev
npm run build:production
cd mobile && npm audit --omit=dev
```

`validate:env` checks the database, HTTPS origin, Clerk, encryption, and cron configuration. `validate:env:full` additionally requires Stripe, Plaid, OpenAI, Supabase, and all Stripe plan prices. Values are never printed.

Review audit findings before release. Do not use `npm audit fix --force` without testing the resulting major-version changes.

## 2. Required production configuration

Core:

- `DATABASE_URL`
- `NEXT_PUBLIC_APP_URL` using HTTPS
- `NEXT_PUBLIC_AUTH_MODE=clerk` and `AUTH_MODE=clerk`
- Clerk publishable, secret, and webhook keys
- `ENCRYPTION_KEY` with at least 32 characters
- `CRON_SECRET` with at least 32 characters

Full launch:

- Stripe secret, webhook, publishable, and plan price values
- Plaid client ID and secret
- OpenAI API key
- Supabase URL and service-role key

Generate encryption and cron secrets independently. Store server values only in the deployment secret manager; never expose them through `NEXT_PUBLIC_*` or `EXPO_PUBLIC_*` variables.

## 3. Database release

1. Take a managed PostgreSQL snapshot.
2. Run `npm run db:deploy` with the production `DATABASE_URL`.
3. Run `npm run db:seed` to upsert plans and system expense categories.
4. Confirm the migration table includes `20260619000000_phase5_expense_idempotency`.
5. Keep the pre-release snapshot until smoke testing is complete.

The Phase 5 migration adds a nullable mobile mutation key and a tenant-scoped unique index. Existing expenses remain unchanged.

## 4. Vercel release

`vercel.json` runs `npm run build:vercel`, which validates core configuration, applies pending Prisma migrations, upserts idempotent seed data, and builds Next.js. It also invokes Plaid synchronization daily at 12:00 UTC. Vercel sends `Authorization: Bearer $CRON_SECRET` when that secret is configured.

After deployment:

```text
GET /api/health/live   -> 200 live
GET /api/health/ready  -> 200 ready
```

The readiness response checks PostgreSQL connectivity, the migrated application schema, and core configuration. It reports provider availability without exposing secret values. Do not promote a deployment when readiness returns `503`.

## 5. Provider activation order

1. Clerk: production domain, Native API, organization roles, and webhook.
2. Supabase: private document bucket and service-role key.
3. Stripe: products/prices, checkout, portal, and webhook replay.
4. Plaid: production application, redirect/domain configuration, and first sync.
5. OpenAI: project key, budget limits, and Advisor/Document smoke tests.

Activate one provider at a time and recheck `/api/health/ready` after each change.

## 6. Mobile release

Create EAS `development`, `preview`, and `production` environments containing:

- `EXPO_PUBLIC_API_URL`
- `EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY`

Both values are embedded in the client bundle and must be safe to expose. Production validation rejects a non-HTTPS API URL.

```bash
cd mobile
npm ci
npm run typecheck
EAS_BUILD_PROFILE=production npm run validate:env
eas init
eas build --profile preview --platform all
eas build --profile production --platform all
```

Run preview builds on physical iOS and Android devices before store submission.

## 7. Smoke test

- Sign in and confirm the correct personal or organization workspace.
- Create, edit, and archive representative financial records.
- Create a mobile expense offline, reconnect, and confirm exactly one record is created.
- Connect Plaid and confirm an idempotent sync.
- Complete Stripe checkout and portal access with test-mode events first.
- Upload a receipt and run Document Intelligence.
- Ask the Advisor a question and save a recommendation.
- Export PDF, CSV, and Excel reports.

## 8. Rollback

1. Roll Vercel back to the prior deployment.
2. Disable scheduled syncs and provider webhooks if they are causing writes.
3. Preserve logs and request IDs from failing API responses.
4. Restore the database snapshot only when a data migration is proven unsafe; application rollback should be attempted first.
