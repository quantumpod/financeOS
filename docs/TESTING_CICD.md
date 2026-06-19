# Testing And CI/CD Strategy

Automated checks:

- `npm run typecheck` validates TypeScript.
- `npm run lint` validates Next.js and React lint rules.
- `npm test` covers the financial calculation engine.
- `npm run db:generate` verifies Prisma client generation.
- `cd mobile && npm run typecheck` validates the Expo application.
- `cd mobile && npm run export:web` verifies Expo Router can bundle every mobile route.
- `npm run validate:env` validates the production core without revealing secret values.
- `npm run validate:env:full` is the full provider launch gate.

CI:

- GitHub Actions runs on pushes and pull requests.
- PostgreSQL 16 runs migrations and tenant-isolation integration tests.
- The workflow validates both the Next.js application and `mobile/` with Node 22.

Recommended next tests:

- Server action authorization tests for each role.
- Prisma integration tests for tenant isolation.
- Playwright smoke tests for dashboard, CRUD flows, report export, and document upload.
- Webhook replay tests for Clerk and Stripe event payloads.
- Physical-device smoke tests for Clerk sessions, offline expense replay, camera permissions, and document upload.
