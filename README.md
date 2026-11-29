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

The current Vercel cron entry calls:

`/api/index?endpoint=collect-fixtures`

at `0 10 * * *` (10:00 UTC / 11:00 AM Africa/Lagos). **The current handler does not yet implement a `collect-fixtures` route**, so this cron is not a working fixture-collection pipeline. Do not rely on it until the route is implemented, tested against the configured football and basketball providers, and verified to write to the intended Supabase tables idempotently.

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
