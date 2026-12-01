# OddsGPT NG Backend

This repository deploys the backend as a Vercel Serverless Function.

## Repository layout

- `api/index.js` — the single API handler for the backend routes.
- `package.json` — Node.js project metadata; uses ES modules and requires Node.js 20 or newer.
- `vercel.json` — Vercel configuration and scheduled fixture-collection request.
- `schema.sql` — legacy/partial schema reference. It is **not** a complete migration for every table used by the current API. Do not run it against production as a blanket setup or replacement.

There is no `BACKEND/` directory and no root-level `index.js` in this repository.

## Vercel project settings

For the Vercel project connected to this repository:

1. Set **Root Directory** to the repository root (the directory containing this README and `package.json`). Do not set it to `BACKEND`.
2. Use the **Other** framework preset unless the project has a deliberate, separately documented preset.
3. Use Node.js 20 or newer.
4. Deploy from the intended branch only after reviewing the commit and deployment logs. A previous production deployment was built from commit `97f5c75`; the `api/index.js` file at that exact commit had no exported handler, while the newer repository version has `export default async function handler(...)`. Confirm the deployed commit is current before diagnosing the current source as missing an export.

The API handler is located at `/api/index.js`, so the function URL is:

`https://<your-backend-domain>/api/index`

The application currently uses the `endpoint` query parameter for its API routes, for example `/api/index?endpoint=status`.

## Scheduled collection

The Vercel cron calls `/api/index?endpoint=collect-fixtures` at `0 10 * * *` (10:00 UTC / 11:00 AM Africa/Lagos). The repair branch contains an authenticated collector. It defaults to the next two calendar dates (today and tomorrow); `FIXTURE_LOOKAHEAD_DAYS` can be set from 1 to 8 to extend the window:

- Football: API-Football `GET /fixtures?date=YYYY-MM-DD`.
- Basketball: API-Sports Basketball `GET /games?date=YYYY-MM-DD&timezone=Africa/Lagos`. This path is intentionally skipped unless `ENABLE_BASKETBALL_COLLECTION=true`; verify the existing API-Sports plan supports the current season before enabling it.
- Both use the existing `API_FOOTBALL_KEY` / `API_BASKETBALL_KEY` and `x-apisports-key` header.
- Fixtures are normalized and upserted into the additive `fixture_cache` table using provider fixture IDs. A failed provider request does not delete or overwrite previously cached dates.
- Bookmaker markets are collected from the providers' odds endpoints when available: API-Football `/odds?date=...` (paginated) and API-Sports Basketball `/odds?league=...&season=...`. Each returned price is stored with its market, bookmaker, source and provider update time (or the collection timestamp when the provider omits one). Fixtures without returned prices remain with `odds: null` and empty markets; no odds are fabricated.

Before testing the cron on a preview deployment:

1. Apply `migrations/2026-11-29-fixture-cache.sql` and `migrations/2026-12-01-daily-slips.sql` to a separate Preview Supabase database before testing collection/publication. These are additive tables and do not alter customer, payment, or subscription records. Do not run them against Production as a substitute for Preview testing.
2. Set a strong `CRON_SECRET` in Vercel Preview and Production environments. Vercel sends this as `Authorization: Bearer <CRON_SECRET>` for cron requests.
3. Verify provider keys and database access using the preview deployment, then invoke the collector and inspect the returned per-date/per-sport counts.
4. Do not rely on the schedule until a successful preview run confirms fixture rows and bookmaker market rows are written, provider quotas are sufficient, and repeated runs upsert without duplicates.

The current daily collection schedule is 11:00 WAT. Shared FREE-slip publication runs at 11:10 WAT (10:10 UTC), ten minutes after fixture collection. The publisher checks for an existing daily record first and publishes only a current selection with a fixture ID, decimal odds, market, bookmaker, odds source, and valid update timestamp. If no complete verified selection is available, it returns a non-success result and publishes nothing; it never fabricates odds. Daily subscription quota reset remains a separate workflow.

## Environment variables

Configure secrets in Vercel Project Settings → Environment Variables. Never commit secret values.

The current backend references these names:

- `SUPABASE_URL`
- `SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY`
- `API_FOOTBALL_KEY`
- `API_BASKETBALL_KEY`
- `GEMINI_API_KEY`
- `GROQ_API_KEY`
- `PAYSTACK_SECRET_KEY`
- `PAYSTACK_PUBLIC_KEY`
- `ADMIN_EMAILS`

Availability flags from the status endpoint only confirm that an environment variable is present; they do not prove that a provider key is valid or that its API quota/entitlements work.

## Production safety

- Do not overwrite or reset Supabase customer, subscription, or payment data.
- Do not apply `schema.sql` to production without first comparing it with the live schema and preparing a reviewed, additive migration.
- Verify payment activation server-side with Paystack; a receipt or client-side claim is not proof of payment.
- Test API routes and scheduled collection on a non-production deployment before promoting changes.
- Keep the last known-good fixture cache if a scheduled provider request fails; do not publish fabricated fixtures or odds.

## Paystack webhook

Configure the Paystack webhook to point to:

`https://<your-backend-domain>/api/index?endpoint=paystack-webhook`

Confirm the deployed handler's actual webhook route and Paystack dashboard configuration before changing the live webhook URL.
