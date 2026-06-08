# TableCraft — Restaurant Website Platform

A multi-tenant SaaS where restaurants sign up and get a ready-made website with:

- **Online bookings** — public reservation form + an owner dashboard to manage them.
- **PDF menu** — owners upload a PDF; it's shown on the public site.
- **AI website assistant** — owners describe changes in plain language and the AI
  updates the site's **content** and **theme** (colours, fonts, layout).
- **Metered AI usage** — each restaurant holds a prepaid token-credit balance,
  topped up in **5 CHF bundles via TWINT (through Stripe)**.

## Tech stack

- **Next.js 15 (App Router) + TypeScript**, **Tailwind CSS**
- **Prisma** ORM — SQLite for local dev, Postgres-ready for production
- **Auth.js (NextAuth)** credentials auth
- **Anthropic Claude** for the AI assistant (tool-use → validated content/theme patches)
- **Stripe** for TWINT payments

## How it fits together

| Area | Path |
| --- | --- |
| Public restaurant site | `app/r/[slug]/` (home, `menu`, `book`) |
| Owner dashboard | `app/dashboard/` (overview, bookings, menu, settings, assistant, billing) |
| Shared content/theme schemas (single source of truth) | `lib/schemas.ts` |
| AI assistant (Claude tool-use) | `lib/ai.ts`, `app/api/ai/assist/route.ts` |
| Credit metering + ledger | `lib/credits.ts` |
| TWINT/Stripe top-ups | `lib/stripe.ts`, `app/api/billing/*` |
| Tenant resolution (URL model seam) | `lib/tenant.ts`, `middleware.ts` |
| File storage (menu PDFs) | `lib/storage.ts` |

The AI can only ever emit `update_content` / `update_theme` tool calls whose
inputs are validated against the **same Zod schemas** the manual editors use, so
AI edits are always safe and predictable.

## Local setup

```bash
# 1. Install
npm install

# 2. Configure env
cp .env.example .env
#   - set ANTHROPIC_API_KEY to use the AI assistant
#   - set STRIPE_SECRET_KEY / STRIPE_WEBHOOK_SECRET to test payments
#   - SEED_FREE_TOKENS=true grants the demo restaurant credits for testing

# 3. Create the database + seed demo data
npx prisma migrate dev --name init
npm run db:seed

# 4. Run
npm run dev
```

Open http://localhost:3000.

**Demo login** (from the seed): `owner@example.com` / `password123`
**Demo public site:** http://localhost:3000/r/bella

## Testing payments (TWINT via Stripe)

TWINT has no direct merchant API; we use Stripe's `twint` payment method.

1. Use a Stripe **test-mode** secret key in `.env`.
2. Forward webhooks locally:
   ```bash
   stripe listen --forward-to localhost:3000/api/billing/webhook
   ```
   Put the printed `whsec_...` into `STRIPE_WEBHOOK_SECRET`.
3. In the dashboard → **Billing**, click *Buy 5 CHF of AI usage (TWINT)* and
   complete the test payment. Credits are granted by the webhook (never by the
   client redirect), so payment can't be faked.

## URLs & SEO

- **URLs (progressive model):** restaurants are served path-based at `/r/[slug]`
  today. Tenant resolution lives in one helper (`lib/tenant.ts`) and a
  pass-through `middleware.ts`, and `Restaurant.customDomain` already exists — so
  subdomains (`bella.app.com`) and custom domains (`bella.ch`) can be switched on
  later without a rewrite.
- **SEO:** server-rendered pages, per-restaurant `<title>`/meta/Open Graph,
  JSON-LD `Restaurant` structured data (`components/RestaurantJsonLd.tsx`),
  `app/sitemap.ts`, and `app/robots.ts`.

### Getting found on Google

Strong technical SEO is built in, but ranking also depends on factors outside
the website. The biggest free lever for a restaurant is a **Google Business
Profile** (https://www.google.com/business/) — it's what puts a restaurant on
Google Maps and in the local results. A restaurant's own custom domain (the URL
upgrade above) also helps it rank for its own name. No tool can guarantee the #1
spot.

## Production notes

- Switch `datasource db.provider` in `prisma/schema.prisma` to `postgresql` and
  point `DATABASE_URL` at a Postgres database.
- Replace `lib/storage.ts` with an S3/Blob implementation for durable PDF storage.
- Set a strong `AUTH_SECRET` and the real `APP_URL`.
