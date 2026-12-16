# CLAUDE.md

Guidance for Claude Code (and other AI agents) working in this repository.

## What this is

**KinCare** — a mobile-first React SPA for kinship/foster carers to keep one portable
record per child (care logs, meds, health, court dates, case notes, life story, network,
carer wellbeing). The backend is **Supabase** (Postgres + Auth + Edge Functions),
consumed via `@supabase/supabase-js` through a thin adapter in `src/api/client.js`.
Payments are **Stripe** (AUD). Access is enforced by Postgres Row-Level Security —
each carer privately owns their rows (`user_id = auth.uid()`).

> History: this app was migrated off a hosted Base44 backend. No Base44 code, SDK,
> or `VITE_BASE44_*` env var remains — ignore any older doc that mentions Base44.

## Stack & tooling

- React 18 + React Router 6, **Vite 6**, Tailwind 3, shadcn/ui (Radix), lucide-react.
- Backend via `@supabase/supabase-js`; server state via `@tanstack/react-query`.
  Auth via `src/lib/AuthContext.jsx` over the adapter's `api.auth.*`.
- **Package manager: npm** (commit `package-lock.json`). Node 20+.
- This is a **JavaScript** project (`.jsx`), not TypeScript. Only `src/utils/index.ts`
  and the `.test.ts` files are TS.

## Commands

```bash
npm install            # deps
npm run dev            # dev server (Vite, HMR)  → http://localhost:5173
npm run build          # production build → dist/
npm run preview        # serve the build
npm run lint           # eslint (errors only); npm run lint:fix to autofix
npm run lint:claims    # fail on banned clinical/TGA terms in src/ copy
npm run typecheck      # tsc -p ./jsconfig.json (TS files only — see note below)
npm run test           # vitest run  (npm run test:watch / test:coverage)
```

Before declaring work done, run **build + lint + lint:claims + typecheck + test** and
confirm all are green. For backend changes also run the RLS probe (below).

## Backend & security (important)

- **Migrations** live in `supabase/migrations/` and apply in filename order
  `0001..0007`. Order matters: 0004 grants table access to `authenticated`, and
  **0005 must run after it** to lock down `profiles` column privileges. Never
  reorder or hand-edit an already-applied migration; add a new numbered one.
- **MFA step-up is enforced in RLS, not the router** (0006). Every child-record
  table carries a RESTRICTIVE `*_require_mfa` policy calling `public.mfa_satisfied()`,
  which is true when the caller's JWT says `aal2` **or** the caller has no verified
  factor in `auth.mfa_factors`. That "or" is load-bearing: it keeps the gate
  invisible to carers who never enrolled. Do not make it unconditional — with
  owner-scoped rows and no household model, a locked-out carer's child records are
  unreachable by anyone else. `RequireMfa` in the router is UX only and fails open.
- **RLS** is on for every table, strictly owner-scoped. `profiles` billing/role
  columns (`plan`, `subscription_status`, `stripe_customer_id`, `role`) are NOT
  client-writable — only the Stripe webhook (service role) sets them. If you add a
  column a user may edit, extend the column grant in a new migration, not a blanket
  `grant update`.
- **Edge functions** (`supabase/functions/`): `create-checkout-session` (server-side,
  JWT-authed, price from env), `stripe-webhook` (signature-verified, idempotent,
  the sole source of entitlement), and `mfa-recovery-codes` (service-role; hashes,
  issues and burns recovery codes — the only writer of `mfa_recovery_codes`, which
  has FORCE RLS and zero policies), and `delete-account` (cancels the carer's Stripe
  subscription, then deletes the auth user; every table cascades from `auth.users`;
  needs aal2 when an authenticator is enrolled). Never grant entitlement from the client.
- **Prove the security model** after any migration/RLS change:
  `supabase start && supabase db reset` then
  `SUPABASE_URL=… SUPABASE_ANON_KEY=… node supabase/tests/rls_probe.mjs` (expect 14/14).
- **Data model** is generated from `supabase/schema-source/*.json`; entity access in
  code is `api.entities.<Name>.list()/.filter()/.create()/...` (see `src/api/client.js`
  for the entity→table map).

## Conventions & gotchas

- **Path alias:** `@/` → `src/` (configured in `jsconfig.json`, `vite.config.js`, `vitest.config.js`).
- **ESLint scope:** only lints `src/components/**` and `src/pages/**`. `src/lib/**` and
  `src/components/ui/**` are intentionally ignored. The rule that bites most is
  `unused-imports/no-unused-imports` (an unused lucide icon import fails lint).
- **Typecheck scope:** `jsconfig.json` sets `checkJs: false`, so `tsc` only checks real
  `.ts`/`.tsx` files. Do **not** flip `checkJs` back on — the untyped shadcn `.jsx`
  components produce hundreds of false errors. Add typing as `.ts`/`.tsx` instead.
- **shadcn/ui components** (`src/components/ui/`) are generated; avoid hand-editing them.
- **Env:** browser vars must be `VITE_`-prefixed (`VITE_SUPABASE_URL`,
  `VITE_SUPABASE_ANON_KEY`, `VITE_STRIPE_PUBLISHABLE_KEY`). Never put secret /
  service-role / Stripe-secret keys in any `VITE_` var or `.env.local`. Keep `.env*`
  out of git (`.gitignore` allows only `.env.example`).
- **Config:** brand, legal entity/ABN, contact and versions live in `src/config/app.js`.
  Legal pages should read from it; when adding legal copy, use the config, don't hardcode.
- **Tests** live beside code as `*.test.{js,jsx,ts}`, run under jsdom via `vitest.config.js`
  (which forces the Supabase/Stripe env vars empty so the "backend not configured"
  contract stays hermetic). Prefer testing pure helpers and presentational components;
  don't hit a live backend in unit tests.

## Always

- Keep config env-driven; never hardcode the backend URL or any secret.
- This app handles **sensitive data about children** (health, court, identifying info) —
  hold a high bar on input handling, logging, and access checks. When touching RLS,
  grants, or the webhook, re-run the RLS probe and confirm 14/14.
