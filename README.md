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
#   - set DATABASE_URL to a Postgres database (local Postgres, or a free
#     hosted one such as Neon: https://neon.tech)
#   - set ANTHROPIC_API_KEY to use the AI assistant
#   - set STRIPE_SECRET_KEY / STRIPE_WEBHOOK_SECRET to test payments
#   - SEED_FREE_TOKENS=true grants the demo restaurant credits for testing

# 3. Create the database + seed demo data
npx prisma migrate dev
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

## Run it on GitHub (Codespaces)

You can run the **full app** (server + database) in the cloud without installing
anything, using GitHub Codespaces:

1. On the GitHub repo, click **Code → Codespaces → Create codespace on
   `<branch>`**.
2. Wait for it to build. It automatically starts a Postgres database, installs
   dependencies, applies the schema, and seeds demo data (see
   `.devcontainer/`).
3. In the Codespace terminal, run:
   ```bash
   npm run dev
   ```
4. When prompted, **open the forwarded port 3000** in your browser. Visit
   `/r/bella` for the demo site, or log in at `/login` with
   `owner@example.com` / `password123`.

Notes:
- The preview URL works while the Codespace is running and is private to your
  GitHub account by default (make port 3000 **Public** in the Ports tab to
  share it). This is great for previewing — for a permanent public link, deploy
  to Vercel (below).
- For the **AI assistant**, add `ANTHROPIC_API_KEY` (Codespaces secret or
  `.env`). For **payments**, add the `STRIPE_*` keys. The rest works without
  them.
- GitHub **Pages** can't host this app — it only serves static sites, and this
  app needs a live server + database.

## Deploy to Render (simplest — app + database together)

Render can provision the web app **and** a Postgres database from the
`render.yaml` blueprint in this repo, and menu PDFs are stored in that database
(no separate file-storage service needed).

1. Sign in at **https://render.com** (Continue with GitHub).
2. **New → Blueprint** → connect this repository. Render reads `render.yaml` and
   shows a web service + a Postgres database to create.
3. It auto-wires `DATABASE_URL`, generates `AUTH_SECRET`, and sets the site URL
   automatically. The only field to fill in is **`ANTHROPIC_API_KEY`** (for the
   AI assistant; leave the `STRIPE_*` ones blank until you want payments).
4. Click **Apply**. After the build, open the service URL —
   `https://restaurant-website-XXXX.onrender.com` — and sign up at `/signup`.

> Free tier notes: the web service sleeps after inactivity (first visit wakes it,
> ~30s), and the free database expires after ~90 days. Fine for trying it out;
> upgrade the plans in `render.yaml` for production.

## Deploy to Vercel

The app is Vercel-ready. You need a **Postgres database** and **Vercel Blob**
storage (for menu PDFs) — both have free tiers.

1. **Push the repo to GitHub** (already done) and import it at
   https://vercel.com/new → select this repository.
2. **Add a Postgres database**: in the Vercel project, **Storage → Create →
   Postgres** (or use [Neon](https://neon.tech)). Vercel sets `DATABASE_URL`
   automatically; for an external DB, add it as an env var yourself.
3. **(Optional) Blob storage for PDFs**: by default menu PDFs are stored in the
   Postgres database, so this isn't required. If you'd rather use Vercel Blob,
   add **Storage → Create → Blob** (sets `BLOB_READ_WRITE_TOKEN`) and set
   `FILE_STORAGE=blob`.
4. **Add the remaining environment variables** (Project → Settings →
   Environment Variables):
   - `AUTH_SECRET` — run `openssl rand -base64 32`
   - `APP_URL` and `AUTH_URL` — your deployment URL, e.g. `https://your-app.vercel.app`
   - `ANTHROPIC_API_KEY` — for the AI assistant
   - `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET` — for TWINT payments
   - (optional) `TOKENS_PER_CHF5`, `AI_TOKEN_MARKUP`, `AI_MODEL`
5. **Deploy.** The build command (in `vercel.json`) runs
   `prisma generate && prisma migrate deploy && next build`, so the database
   schema is applied automatically on each deploy.
6. **Point Stripe's webhook** at `https://your-app.vercel.app/api/billing/webhook`
   (Stripe Dashboard → Developers → Webhooks) and copy its signing secret into
   `STRIPE_WEBHOOK_SECRET`.

> First-time data: the production DB starts empty. Sign up at `/signup` to
> create the first restaurant (the `db:seed` script is for local demo data
> only).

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

- The database is **PostgreSQL** (`prisma/schema.prisma`); point `DATABASE_URL`
  at your hosted Postgres. Migrations apply via `prisma migrate deploy`.
- Menu PDFs use **Vercel Blob** automatically when `BLOB_READ_WRITE_TOKEN` is
  set; otherwise they fall back to the local `storage/uploads` folder (dev only).
  `lib/storage.ts` is the single place to swap in S3 if preferred.
- Set a strong `AUTH_SECRET` and the real `APP_URL` / `AUTH_URL`.
