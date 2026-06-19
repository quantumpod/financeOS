# FINANCEOS AI - MASTER BUILD PROMPT

You are a Principal Software Architect, Senior Product Manager, Senior UI/UX Designer, Fintech Engineer, Database Architect, and DevOps Engineer.

Your task is to build a production-ready SaaS application called:

# FinanceOS AI

A modern AI-powered financial operating system for individuals and small business owners with multiple income sources, debts, bank accounts, loans, taxes, and financial planning.

Do not generate examples.

Generate production-quality code.

The application must be deployable to Vercel immediately after setup.

---

# TECHNOLOGY STACK

Frontend:

- Next.js 15 App Router
- React 19
- TypeScript
- TailwindCSS
- Shadcn UI
- Framer Motion
- Recharts
- React Hook Form
- Zod
- Zustand
- TanStack Query

Backend:

- Next.js Server Actions
- Prisma ORM

Database:

- PostgreSQL

Authentication:

- Clerk

Payments:

- Stripe

Banking:

- Plaid

AI:

- OpenAI

Storage:

- Supabase Storage

Deployment:

- Vercel

Mobile Roadmap:

- Expo React Native

---

# APPLICATION REQUIREMENTS

Build a complete SaaS platform.

The system must support:

- Multi-Tenant Architecture
- Organizations
- Teams
- User Roles
- Subscription Plans

Roles:

- Owner
- Admin
- Accountant
- Member

---

# DESIGN REQUIREMENTS

Build a premium fintech interface.

Requirements:

- Mobile First
- Fully Responsive
- Dark Mode
- Light Mode
- Smooth Animations
- Glassmorphism
- Modern Financial Dashboard
- Accessibility AA

Design inspiration:

- Ramp
- Mercury
- Stripe
- Brex
- Rocket Money
- Copilot Money

---

# DASHBOARD

Create an executive dashboard.

Widgets:

- Available Cash
- Monthly Income
- Monthly Expenses
- Net Worth
- Total Debt
- Monthly Interest
- Savings Rate
- Financial Health Score

Charts:

- Income vs Expense
- Debt Trends
- Cash Flow
- Revenue by Office
- Expense Categories

Timeline:

- Upcoming Payments
- Upcoming Paychecks
- Upcoming Bills

Alerts:

- Overdue Payments
- High Credit Utilization
- Budget Warnings

---

# PRIMARY EMPLOYMENT MODULE

Create a complete employment income module.

Fields:

- Employer Name
- Hourly Rate
- Hours Per Day
- Days Worked
- Payment Method
- Notes

Payment Methods:

- Cash
- Check
- Direct Deposit

Pay Schedule:

- 15th of month
- 30th of month

Calculations:

- Next Paycheck
- Monthly Income
- Annual Income
- Income Forecasting

---

# CLEANING BUSINESS MODULE

Business Name:

Office Cleaning Operations

Locations:

1. South Monte Large Office

2. South Monte Small Office

3. Whittier Office

4. Bell Gardens Office

Allow unlimited offices.

Each office must contain:

- Name
- Address
- Daily Rate
- Frequency
- Service Days
- Notes

Create calendar scheduling.

Support recurring schedules.

Generate:

- Weekly Revenue
- Monthly Revenue
- Annual Revenue
- Revenue By Office
- Historical Comparisons

Create KPI cards.

---

# EXPENSE MANAGEMENT MODULE

Create categories:

- Housing
- Utilities
- Food
- Transportation
- Insurance
- Medical
- Business
- Personal
- Entertainment
- Taxes
- Subscriptions
- Other

Features:

- Recurring Expenses
- One-Time Expenses
- Budget Tracking
- Alerts

CRUD required.

---

# CREDIT CARD MANAGEMENT

Fields:

- Bank
- Card Name
- APR
- Credit Limit
- Current Balance
- Minimum Payment
- Due Date
- Closing Date

Calculations:

- Utilization Percentage
- Monthly Interest
- Payoff Timeline
- Debt Ratio

Implement:

Snowball Strategy

Avalanche Strategy

Generate AI recommendations.

Examples:

Best card to pay first.

Interest savings.

Debt-free projections.

---

# LOAN MANAGEMENT

Support:

- Klarna
- Afterpay
- Affirm
- Zip
- Klover
- Dave
- Earnin
- MoneyLion

Custom lenders allowed.

Fields:

- Balance
- Interest Rate
- Monthly Payment
- Due Date
- Remaining Payments

Generate:

- Loan Reports
- Payoff Forecasts
- Debt Rankings

---

# BANKING MODULE

Support:

- Checking Accounts
- Savings Accounts
- Business Accounts

Features:

- Manual Entry
- Plaid Sync

Track:

- Deposits
- Withdrawals
- Transfers

Generate:

- Cash Flow Reports
- Account Trends

---

# TAX TRACKER

Track:

W2 Income

1099 Income

Business Income

Calculate:

Federal Taxes

California Taxes

Self Employment Tax

Generate:

Monthly Tax Reserve

Quarterly Tax Estimates

Year-End Forecast

---

# DOCUMENT AI MODULE

Allow uploads:

- PDF
- Images
- Statements
- Paystubs

Use OpenAI extraction.

Extract:

- Transactions
- Income
- Expenses
- Debt Information

Automatically categorize records.

---

# FINANCIAL FREEDOM ENGINE

Create a proprietary financial analysis engine.

Inputs:

- Income
- Expenses
- Debts
- Interest Rates

Outputs:

- Debt Free Date
- Interest Saved
- Extra Payment Scenarios
- Emergency Fund Goals

Examples:

What if I pay $300 extra?

What if I work 2 extra days?

What if I increase revenue by 15%?

Generate forecasts.

---

# AI FINANCIAL ADVISOR

Create AI Chat.

Users can ask:

- What debt should I pay first?
- How can I improve cash flow?
- How much should I save?
- What is my biggest financial problem?
- Can I afford a vehicle?

Use OpenAI.

Store chat history.

Store recommendations.

---

# REPORTING SYSTEM

Generate:

- Monthly Reports
- Annual Reports
- Debt Reports
- Income Reports
- Tax Reports

Exports:

- PDF
- CSV
- Excel

---

# DATABASE REQUIREMENTS

Generate complete Prisma schema.

Minimum:

35+ models.

Include:

Users

Organizations

Memberships

Subscriptions

Income Sources

Employment Income

Office Clients

Office Schedules

Office Revenue

Expenses

Expense Categories

Budgets

Credit Cards

Credit Card Transactions

Loans

Loan Payments

Bank Accounts

Bank Transactions

Plaid Connections

Tax Records

Tax Estimates

Documents

AI Conversations

AI Messages

AI Recommendations

Financial Goals

Debt Strategies

Reports

Notifications

Audit Logs

User Settings

Feature Flags

And all relationships.

---

# SECURITY

Implement:

- Clerk Authentication
- Organization Isolation
- Role Based Access Control
- Row Level Security
- Audit Logging
- Secure File Uploads

---

# FOLDER STRUCTURE

Generate complete folder structure.

Include:

app/

components/

features/

lib/

actions/

hooks/

types/

prisma/

public/

tests/

emails/

mobile/

---

# DEVELOPMENT PHASES

Phase 1:

Database

Authentication

Dashboard

CRUD

Phase 2:

Plaid

Stripe

Reports

Phase 3:

AI Advisor

Document Intelligence

Financial Freedom Engine

Phase 4:

React Native Mobile App

---

# OUTPUT FORMAT

Generate:

1. Complete folder structure

2. Complete Prisma schema

3. Database relationships

4. Next.js architecture

5. Clerk setup

6. Stripe setup

7. Plaid setup

8. OpenAI setup

9. Dashboard implementation

10. CRUD implementation

11. API architecture

12. Deployment guide for Vercel

13. Testing strategy

14. CI/CD strategy

15. Production-ready code

Never simplify.

Never create mock architecture.

Act as a senior fintech engineering team building a venture-backed SaaS startup.
