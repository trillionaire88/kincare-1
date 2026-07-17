# KinCare

KinCare is a mobile-first web app that helps kinship and foster carers keep a single, portable record for each child in their care — daily care logs, medications and health appointments, court dates and case notes, the child's life story and memory box, the surrounding care network, and the carer's own wellbeing. The guiding idea: *every child in care deserves a record that travels with them.*

It is a React single-page app backed by **Supabase** (Postgres + Auth + Edge Functions). Payments use **Stripe** in Australian dollars. Each authenticated carer privately owns their records; access is enforced by Postgres Row-Level Security.

## Tech stack

- **Frontend:** React 18, React Router 6, [Vite](https://vitejs.dev) 6
- **UI:** Tailwind CSS 3 + [shadcn/ui](https://ui.shadcn.com) (Radix primitives), lucide-react icons
- **Backend:** [Supabase](https://supabase.com) — `@supabase/supabase-js` (Postgres, Auth, Edge Functions), row-level security
- **Payments:** Stripe Checkout (AUD) via two Supabase Edge Functions
- **Data/state:** `@tanstack/react-query`
- **Tooling:** ESLint 9 (flat config), TypeScript (typecheck only), Vitest + Testing Library
- **Package manager:** npm (a `package-lock.json` is committed)

## Prerequisites

- **Node.js 20+** and npm 10+
- A **Supabase project** (or the local stack via the Supabase CLI + Docker)
- Optionally a **Stripe** account if you charge for the Pro plan

## Quick start

```bash
# 1. Install dependencies
npm install

# 2. Configure environment
cp .env.example .env.local
#   then edit .env.local: set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY

# 3. Run the dev server (http://localhost:5173)
npm run dev
```

> The app boots without a configured backend (degraded): every data/auth call
> throws a clear, catchable error and the UI shows a "backend not configured"
> notice, until `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` point at a real
> Supabase project. To run the whole stack locally, `supabase start` and use the
> URL/anon key it prints.

## Environment variables

Vite only exposes variables prefixed with `VITE_` to the browser. Copy `.env.example` to `.env.local` and fill these in:

| Variable | Required | What it is / where to get it |
| --- | --- | --- |
| `VITE_SUPABASE_URL` | Yes | Supabase Project URL. Dashboard → Project Settings → API. |
| `VITE_SUPABASE_ANON_KEY` | Yes | Supabase **anon public** key (safe in the browser; RLS enforces access). Same page. |
| `VITE_STRIPE_PUBLISHABLE_KEY` | Only for payments | Stripe **publishable** key (`pk_…`). Leave unset to run without charging. |

Server-side secrets (`STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `STRIPE_PRICE_PRO`) are **Supabase function secrets**, never `VITE_` vars and never committed — see `.env.example` and `GO_LIVE_RUNBOOK.md`.

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Start the Vite dev server with HMR |
| `npm run build` | Production build to `dist/` |
| `npm run preview` | Serve the built `dist/` locally |
| `npm run lint` | ESLint (`--quiet`, errors only) |
| `npm run lint:fix` | ESLint with autofix |
| `npm run lint:claims` | Fail on banned clinical/TGA terms in `src/` copy |
| `npm run typecheck` | `tsc` type-check of the TypeScript sources |
| `npm run test` | Run the Vitest suite once |
| `npm run test:watch` | Vitest in watch mode |
| `npm run test:coverage` | Vitest with a V8 coverage report |

## Project structure

```
.
├── src/
│   ├── api/client.js       # Supabase client + entity/auth adapter (api.entities.*, api.auth.*)
│   ├── config/app.js       # brand, legal entity/ABN, contact, versions (single source of truth)
│   ├── lib/                # AuthContext, query client, plans, entitlements, checkout, utils
│   ├── components/
│   │   ├── ui/             # shadcn/ui primitives (generated; not linted/typechecked)
│   │   ├── home/           # Home-screen widgets (ChildSelector, AlertsUpcoming, ...)
│   │   └── *.jsx           # shared components (Layout, AddChildDialog, disclaimers)
│   ├── pages/              # routed screens (Home, Care, CourtCase, Network, Settings, legal, ...)
│   ├── utils/index.ts      # createPageUrl helper
│   ├── App.jsx             # router + providers
│   └── main.jsx            # entry point
├── supabase/
│   ├── migrations/         # 0001..0005 — schema, RLS, Stripe ledger, grants, column lockdown
│   ├── functions/          # create-checkout-session, stripe-webhook (Edge Functions)
│   ├── schema-source/      # JSON entity definitions the schema is generated from
│   └── tests/rls_probe.mjs # repeatable RLS/paywall security probe
├── index.html
├── vite.config.js
└── vitest.config.js
```

The app shell is a fixed header plus a bottom tab bar (`Home · Life Story · Care · Court & Case · Network`) with a Settings screen — a phone-sized PWA layout.

## Data model & security

- 18 owner-scoped tables (children, medications, health appointments, court dates,
  contact visits, care team, daily logs, incidents, life story, memory box,
  wellbeing, etc.) plus `profiles` and a `stripe_events` idempotency ledger.
- **Row-Level Security** on every table, strictly `user_id = auth.uid()`.
- `profiles` billing/role columns are **not** client-writable (column-level grants,
  migration 0005); entitlement is set only by the Stripe webhook (`service_role`).
- Verify the model any time with `node supabase/tests/rls_probe.mjs` against a
  running stack (see `GO_LIVE_RUNBOOK.md`).

## Testing

Tests live beside the code as `*.test.{js,jsx,ts}` and run under Vitest (jsdom).
The suite covers pure helpers and presentational/business-logic components, plus
the Supabase adapter's normalisation. It deliberately does not hit a live backend;
the RLS probe covers the backend boundary separately.

```bash
npm run test
```

## Going live

See **GO_LIVE_RUNBOOK.md** (numbered zero-to-live), **PLATFORM_STATUS.md** (current
state) and **SHIP_CHECKLIST.md** (plain-English owner steps).

---

© 2026 Every Voice Proprietary Limited (ABN 37 696 098 218)
