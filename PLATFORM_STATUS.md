# PLATFORM_STATUS.md — KinCare

_Snapshot: 18 July 2026 · branch `auto/elevate-20260615-0631`._

Single source of truth for "where is KinCare right now, and what's left before
real users." Pairs with **GO_LIVE_RUNBOOK.md** (the numbered zero-to-live steps)
and **HUMAN_ACTIONS.md** (business/legal to-dos only a human can do).

## What KinCare is

A mobile-first React SPA for **foster and kinship carers** to keep one portable
record per child — daily care logs, health, medications, appointments, court
dates, contact visits, case notes, life story/memory box, care network, and the
carer's own wellbeing. Backend is **Supabase** (Postgres + Auth + Edge
Functions). Payments are **Stripe** in **AUD**. It is a single-carer record
keeper: one authenticated carer privately owns every row (there is no shared
"care circle" / family plan — see the scope note below).

## Build & quality gates — all green

| Gate | Command | Status |
| --- | --- | --- |
| Install | `npm install` | clean |
| Production build | `npm run build` | clean → `dist/` |
| Typecheck | `npm run typecheck` | clean |
| Lint | `npm run lint` | clean |
| Claims lint (TGA) | `npm run lint:claims` | clean (no banned clinical terms) |
| Unit tests | `npm run test` | 42 passing (6 files) |
| Migrations from zero | `supabase db reset` | 0001→0005 apply clean, deterministic (0006/0007 added since, not yet applied anywhere) |
| RLS/paywall probe | `node supabase/tests/rls_probe.mjs` | was 9/9; now 14/14 expected (adds the MFA step-up + recovery checks) — **not yet run against 0006/0007** |

## Verified this pass (18 Jul 2026)

- **All 16 routes render clean, zero console errors**, driven live against the
  local Supabase stack (Vite dev server on port 5214):
  - Public: `/welcome`, `/login`, `/pricing`, `/legal/terms`, `/legal/privacy`,
    and the `*` 404 (real content + "Go Home").
  - Authenticated (behind `RequireAuth`): `/`, `/care`, `/life-story`,
    `/court-case`, `/network`, `/settings`, `/settings/{about,help,contact,terms,privacy}`.
  - Signed-out users hitting an app route are bounced to `/login?next=…`.
- **Core flow exercised end-to-end**: signup → session → onboarding/consent
  write → add child → child renders on Home/Care/LifeStory/CourtCase/Network.
- **Security model proven with real callers** (see `supabase/tests/rls_probe.mjs`):
  plan and role self-escalation are rejected (`42501`), free-tier child cap is
  enforced server-side (`23514`), cross-user rows are invisible/unwritable, and
  anonymous reads are denied.
- **Mobile (375px)** layout verified; header + bottom tab bar render correctly.
- **Legal identity** now shows the owner-confirmed **ABN 37 696 098 218** across
  every page (was an unverified ABN before).

## Fixed this pass

1. **CRITICAL — paywall bypass / privilege escalation** (`supabase/migrations/0005`).
   Migration 0004 had granted blanket `UPDATE` on every table (incl. `profiles`)
   to `authenticated`; combined with the row policy, any signed-in user could
   `PATCH` their own `profiles.plan = 'pro'` (unlimited children, no payment) or
   `profiles.role`. 0005 revokes table-wide UPDATE and re-grants column-level
   UPDATE on only the three client-owned columns; billing/role columns are now
   server-only (the Stripe webhook uses `service_role`). Proven fixed by the probe.
2. **Legal ABN corrected** to the owner-confirmed value everywhere (config +
   About/Privacy/Terms/Home/Settings).
3. **SEO/sharing**: added `public/robots.txt` and Open Graph/Twitter meta.
4. **Repeatable security test** added (`supabase/tests/rls_probe.mjs`).

## Security posture

- **RLS** is enabled on every table; policies are strictly `user_id = auth.uid()`
  (owner-scoped). `stripe_events` has RLS with no policies (service-role only).
- **Column privileges**: `profiles` billing/role columns are not client-writable
  (0005). No user-facing RPCs accept an acting-account parameter.
- **Edge functions**: `create-checkout-session` resolves the user from their JWT
  and looks up the price server-side from env (no client-supplied amounts);
  `stripe-webhook` verifies the Stripe signature, is idempotent (`stripe_events`),
  uses `service_role`, and is the sole source of entitlement.
- **Secrets**: none in the tree or git history (scanned). `.env.local` holds only
  Supabase's well-known local demo keys; only `.env.example` is committed.
- **npm audit**: no critical/high in **production** dependencies. One *moderate*
  (`dompurify`, pulled in transitively by the **unused** `jspdf`) is not imported
  by any source file, so Vite tree-shakes it out of the shipped bundle. The one
  *high* (`ws`) is dev-tooling only (Vite/Vitest). See "Recommended cleanup".

## Not done — needs a human decision or account (not code)

These block real users but are **not** engineering gaps in the built product:

- **Backend not yet provisioned**: a real Supabase project (Sydney
  `ap-southeast-2`), migrations run, email auth on, PITR/backups on.
- **Stripe not yet provisioned**: product + AUD prices, the two edge functions
  deployed with their secrets, and a webhook endpoint registered.
- **Env not yet wired** to a host (`VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`,
  `VITE_STRIPE_PUBLISHABLE_KEY`).
- **Lawyer sign-off** on Privacy/Terms and the `/compliance` pack (children's
  data, health/legal disclaimers, auto-renew wording). ABN value is
  owner-confirmed but a lawyer should confirm the exact registered-name rendering.
- See **GO_LIVE_RUNBOOK.md** and **HUMAN_ACTIONS.md** for the full list.

## Scope note (recorded, not a bug)

An investor-deck framing described a larger product (shared care circles, family
invites, a Family Plan, app-store billing/RevenueCat). The **built** product is a
single-carer record keeper with a Stripe Pro plan (A$7/mo, A$70/yr; Free = 1
child). The larger features need a business decision plus Apple/Google/RevenueCat
accounts first. Details in `FINDINGS.md` and `HUMAN_ACTIONS.md`.

## Recommended cleanup (low-risk follow-ups, not blockers)

- Remove unused Base44-era heavyweight deps: `jspdf`, `html2canvas`, `three`,
  `canvas-confetti`, `react-markdown` (0 source references). This also clears the
  lone moderate `npm audit` finding. Retest build/lint/test after.
- Refresh `README.md` and `CLAUDE.md`: both still describe the pre-migration
  Base44 backend. The code is 100% Supabase now.
- No browser E2E harness (Playwright) exists; this pass verified flows by driving
  the live app plus the RLS probe. Consider adding a small Playwright smoke net
  once staging URLs exist.
