# FinanceOS AI Architecture

FinanceOS AI is a multi-tenant Next.js 15 App Router SaaS. Clerk authenticates users and organizations, Prisma enforces tenant-scoped queries, and provider webhooks synchronize external state.

Core layers:

- `app/`: authenticated route groups, provider webhooks, upload and export APIs.
- `actions/`: server actions for CRUD, forecasts, reports, and AI workflows.
- `components/`: shadcn-style primitives, shell navigation, and chart components.
- `features/`: client-side feature components that need browser APIs.
- `lib/`: Prisma, tenant resolution, RBAC, calculations, encryption, and provider clients.
- `prisma/`: relational schema, seed reference data, and optional PostgreSQL RLS policy script.

Tenant model:

- Clerk user sessions resolve to a `User`.
- Clerk organizations resolve to `Organization.externalId`.
- Personal workspaces use `personal_<clerkUserId>` as the external organization id.
- Every financial domain table carries `organizationId`.
- Mutating server actions call `assertPermission` and write `AuditLog` rows.

Provider boundaries:

- Clerk webhooks upsert users, organizations, and memberships.
- Stripe webhooks update stored subscriptions.
- Plaid access tokens are encrypted before persistence.
- Supabase Storage uploads are handled server-side.
- OpenAI advisor and document extraction store conversations, messages, recommendations, and extraction payloads.

Operations:

- `/api/health/live` identifies a running application instance.
- `/api/health/ready` checks PostgreSQL connectivity, the migrated application schema, and core configuration while exposing only boolean provider state.
- `instrumentation.ts` emits structured request errors for log drains and incident correlation.
- Vercel builds use an environment gate and invoke the authenticated Plaid sync cron daily.
