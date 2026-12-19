# HISAAB

HISAAB is a truck broker money book for Indian brokers and truck owners. It tracks trips, freight, payments, expenses, and who owes whom, in Indian rupees.

Live app: https://transport-broker-finance.vercel.app

## Stack

- Next.js 15, React and TypeScript
- PostgreSQL on Neon in production
- PGlite for local development

## Run locally

Use Node.js and npm:

```sh
npm install
npm run dev
```

Open http://127.0.0.1:3001. Local development uses PGlite when no hosted database URL is set.

## Environment variables

These are names only. Ask Jay for values you need. Never commit environment files or secret values.

- `AUTH_SECRET`
- `AUTH_PROVIDER`
- `DATABASE_URL`
- `DATABASE_POOL_MAX`
- `PGLITE_DATA_DIR`
- `POSTGRES_PRISMA_URL`
- `POSTGRES_URL`
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `MAIL_FROM`
- `SMTP_HOST`
- `SMTP_PORT`
- `SMTP_USER`
- `SMTP_PASS`
- `PLATFORM_ADMIN_EMAILS`
- `TEST_DATABASE_URL`

## Database migrations

The migration runner reads ordered SQL files from `supabase/migrations/`. The `supabase` folder name is historical; these SQL migrations are part of HISAAB's database schema and are required by the app. To apply them to the configured database, run:

```sh
npm run db:migrate:remote
```

Set `DATABASE_URL` first to use a hosted PostgreSQL database. Without a hosted URL, the migration runner uses local PGlite.

## Main routes

- `/` — app entry
- `/login`, `/register`, `/forgot-password` — account access
- `/finance` — home and money position
- `/finance/shipments`, `/finance/shipments/new`, `/finance/shipments/[id]` — trips
- `/finance/trucks`, `/finance/drivers` — fleet records
- `/finance/owners`, `/finance/dealers`, `/finance/people` — contacts
- `/finance/money`, `/finance/transactions`, `/finance/summary` — payments and totals
- `/finance/expenses` — expenses
- `/finance/access`, `/finance/profile`, `/finance/start` — access, profile and setup
- `/admin` — restricted admin pages

## Languages and product rules

HISAAB supports English, Hindi and Gujarati. The language choice is stored in the `app_language` cookie. Every visible word must be translated into all three languages.

Keep these product rules:

- Keep the two-number home screen: **To get** and **To pay**.
- Do not add mandatory fields. Keep fields optional unless a real product rule requires them.
- Keep the demo totals: **To get ₹15,000 / To pay ₹25,000 / Net −₹10,000**.
- Keep demo trip **13** and its financial values unchanged.
- Demo account email: `demo@fleetfuel.local`.

## Checks and deploy

```sh
npm run typecheck
npm run build
```

Deploy with the linked Vercel project and its configured environment values:

```sh
npx vercel deploy --prod --force --yes
```
