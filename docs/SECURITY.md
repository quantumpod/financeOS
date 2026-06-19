# Security Model

Implemented controls:

- Clerk authentication and protected middleware for every finance workspace route.
- Organization isolation through tenant resolution and `organizationId` filters.
- Role based access control for finance writes, documents, advisor, team, billing, and exports.
- Audit logging for mutating workflows and provider events.
- Encrypted Plaid access token persistence using AES-256-GCM.
- Server-side Supabase uploads with MIME and size validation.
- Optional PostgreSQL row level security policies in `prisma/rls.sql`.
- Production environment gate that rejects local authentication, HTTP origins, short encryption keys, and missing core secrets.
- Safe API error responses with server-side request IDs and structured error logs.
- HSTS, clickjacking, MIME-sniffing, referrer, and browser feature-policy headers.
- Database-backed readiness checks that disclose only boolean provider status.

Production hardening checklist:

- Use a strong `ENCRYPTION_KEY` and rotate provider credentials through your secrets manager.
- Apply `prisma/rls.sql` after migrations if the database should enforce tenant isolation directly.
- Restrict Supabase bucket reads to signed URLs or server-mediated downloads.
- Configure Clerk organization roles to match `OWNER`, `ADMIN`, `ACCOUNTANT`, and `MEMBER`.
- Keep Stripe webhook signing and Clerk Svix secrets out of client environments.
- Run `npm run validate:env:full` before every production promotion.
- Connect structured logs to the deployment log drain or an external observability provider and alert on readiness failures.
