# FinanceOS AI

FinanceOS AI is a production-oriented fintech SaaS scaffold for individuals and small business owners with employment income, Office Cleaning Operations revenue, expenses, debt, banking, taxes, documents, reports, and an OpenAI-powered advisor.

## Stack

- Next.js 15 App Router, React 19, TypeScript
- TailwindCSS, shadcn-style UI primitives, Framer Motion, Recharts
- Prisma ORM with PostgreSQL
- Clerk authentication and organizations
- Stripe subscriptions
- Plaid banking sync
- OpenAI advisor and document extraction
- Supabase Storage
- TanStack Query, Zustand-ready structure, React Hook Form/Zod-ready validations

## Quick Start

```bash
npm install
cp .env.example .env.local
npm run db:generate
npm run db:migrate
npm run db:seed
npm run dev
```

Open `http://localhost:3000`.

## Folder Structure

```text
app/          App Router pages, layouts, API routes, webhooks
components/   UI primitives, shell, charts
features/     Browser-only feature components
lib/          Prisma, tenancy, RBAC, providers, calculations
actions/      Next.js server actions
hooks/        Shared React hooks
types/        Shared TypeScript contracts
prisma/       Schema, seed, RLS helper
public/       Static assets
tests/        Vitest coverage
emails/       Product email templates
mobile/       Expo roadmap
docs/         Architecture, deployment, security, CI/CD
```

## Development Phases

Phase 1 is represented by database architecture, authentication, dashboard, CRUD modules, audit logging, and tenant isolation.

Phase 2 is represented by Stripe, Plaid, reports, and exports.

Phase 3 is represented by AI advisor, document extraction, and the financial freedom calculation engine.

Phase 4 is documented in `mobile/README.md` for the Expo React Native app.

See `docs/DEPLOYMENT.md`, `docs/ARCHITECTURE.md`, and `docs/SECURITY.md` for production setup.
