# HISAAB coding notes

- Product: HISAAB, an Indian truck broker and owner money book in rupees. Live: https://transport-broker-finance.vercel.app.
- Stack: Next.js 15, PostgreSQL on Neon in production, PGlite for local development.
- Commands: `npm run dev` (port 3001), `npm run typecheck`, `npm run build`.
- Migrations: SQL is in `supabase/migrations/`; this folder is used by `lib/db/connection.ts` and is required. Run `npm run db:migrate:remote`; set `DATABASE_URL` for hosted PostgreSQL. Without it, migrations run on local PGlite.
- Main routes: `/login`, `/register`, `/forgot-password`, `/finance`, `/finance/shipments`, `/finance/shipments/new`, `/finance/trucks`, `/finance/drivers`, `/finance/owners`, `/finance/dealers`, `/finance/people`, `/finance/money`, `/finance/transactions`, `/finance/summary`, `/finance/expenses`, `/finance/access`, `/finance/profile`, `/finance/start`, `/admin`.
- Translations live in `lib/finance/translations.ts`; the language preference uses the `app_language` cookie. Languages: English, Hindi and Gujarati. Translate every visible word in all three languages.
- Keep the two-number home screen (**To get**, **To pay**). Do not add mandatory fields without a product need. Preserve demo numbers **To get ₹15,000 / To pay ₹25,000 / Net −₹10,000** and demo trip **13**.
- Demo account: `demo@fleetfuel.local`. Ask Jay for any environment values. Never commit secrets.
- Deploy with `npx vercel deploy --prod --force --yes`.
