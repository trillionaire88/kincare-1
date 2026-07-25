# GO_LIVE_RUNBOOK.md — KinCare

Numbered, zero-to-live sequence for a developer taking KinCare to production.
Plain-English owner framing is in **SHIP_CHECKLIST.md**; the current state is in
**PLATFORM_STATUS.md**; business/legal to-dos are in **HUMAN_ACTIONS.md**.

Money is **AUD**. Legal entity: **Every Voice Pty Ltd, ABN 37 696 098 218**.
Do everything in **Stripe test mode** and a **staging** Supabase project first,
then repeat for live. Nothing here needs application code changes.

---

## 0. Prerequisites

- Node.js 20+ and npm 10+ (`node -v`, `npm -v`). Repo pins nothing yet — use an
  `.nvmrc`/CI matrix of Node 20 or 22.
- Supabase CLI (`supabase --version`) and Docker (only for local verification).
- A Stripe account and a hosting account (Vercel / Netlify / Cloudflare Pages).

## 1. Verify the build locally (should already be green)

```bash
npm install
npm run build        # -> dist/  (production bundle)
npm run typecheck
npm run lint
npm run lint:claims  # TGA banned-term guard
npm run test         # 42 unit tests
```

## 2. (Optional but recommended) Prove the backend locally

```bash
supabase start
supabase db reset    # applies migrations 0001..0007 from zero, deterministically
SUPABASE_URL=http://127.0.0.1:54421 \
SUPABASE_ANON_KEY="$(supabase status -o json | jq -r .ANON_KEY)" \
  node supabase/tests/rls_probe.mjs      # expect 14/14 pass
supabase stop
```

The probe proves RLS + the paywall/role lockdown with real authenticated users.
Re-run it against staging (step 4) before trusting the live security model.

## 3. Create the Supabase project (staging, then prod)

1. New Supabase project in **Sydney (`ap-southeast-2`)** so children's data stays
   in Australia.
2. In the SQL editor run the migrations **in order**:
   `supabase/migrations/0001 → 0002 → 0003 → 0004 → 0005 → 0006 → 0007`. Do not
   reorder — 0004 grants table access and **0005 must run after it** to lock down
   `profiles`; 0006 adds the MFA step-up gate and 0007 the recovery codes that
   make it safe to arm. (Or `supabase link` + `supabase db push`.)
3. Authentication → Providers → enable **Email**. Optionally enable Google/Apple
   (the UI already offers those buttons; configure the providers to use them).
4. Authentication → **Multi-Factor Authentication → enable TOTP** (a Supabase
   **Pro** feature; `supabase/config.toml` only governs the local stack). Until
   this is on, `supabase.auth.mfa.enroll()` fails and Settings shows the error —
   nothing else breaks, because the RLS gate is graceful for carers with no
   verified factor. Then deploy the recovery function:
   `supabase functions deploy mfa-recovery-codes`. **Deploy it before telling any
   carer to turn two-step verification on**: without it there is no way back from
   a lost phone, and no one else can open that child's record.
5. Project Settings → Database → enable **Point-in-Time Recovery / backups**.
6. Project Settings → API → copy the **Project URL** and **anon public key** (for
   step 6). Never expose the `service_role` key to the client.

## 4. Re-run the security probe against staging

```bash
SUPABASE_URL=https://YOUR-REF.supabase.co \
SUPABASE_ANON_KEY=<staging anon key> \
  node supabase/tests/rls_probe.mjs      # expect 14/14 pass
```

If email confirmation is ON in staging, temporarily disable it for the probe, or
pre-confirm the two throwaway users — signUp must return a session.

## 5. Set up Stripe (only if charging at launch)

1. Create one **product** "KinCare Pro" with two **AUD recurring prices**:
   A$7/month and A$70/year. Note the monthly **Price ID**.
2. Deploy the edge functions and set their secrets:
   ```bash
   supabase functions deploy create-checkout-session
   supabase functions deploy stripe-webhook
   supabase secrets set STRIPE_SECRET_KEY=sk_live_... \
                        STRIPE_PRICE_PRO=price_... \
                        STRIPE_WEBHOOK_SECRET=whsec_...   # from step 3 below
   ```
3. Stripe → Developers → Webhooks → add an endpoint at your deployed
   `stripe-webhook` URL, subscribing to at least:
   `checkout.session.completed`, `customer.subscription.updated`,
   `customer.subscription.deleted`, `invoice.payment_failed`. Copy its **signing
   secret** into `STRIPE_WEBHOOK_SECRET` (re-deploy secrets).
4. Test with Stripe test cards + `stripe listen`: complete a checkout, cancel a
   sub, and force a failed payment — confirm the user's `profiles.plan` /
   `subscription_status` update correctly and that duplicate events are ignored.

> Not charging at launch? Skip step 5. Leave `VITE_STRIPE_PUBLISHABLE_KEY` unset
> and the Pricing page shows a clear "payments in setup mode" notice; the upgrade
> button fails loudly and **never** simulates a successful payment.

## 6. Wire environment variables

Locally: `cp .env.example .env.local` and fill the three `VITE_` values. On the
host (Vercel/Netlify/Cloudflare Pages) set the **same** variables in its
environment settings:

| Variable | Value |
| --- | --- |
| `VITE_SUPABASE_URL` | Project URL from step 3.5 |
| `VITE_SUPABASE_ANON_KEY` | anon public key from step 3.5 |
| `VITE_STRIPE_PUBLISHABLE_KEY` | Stripe **publishable** key (only if using payments) |

Never put `service_role` / `STRIPE_SECRET_KEY` / `STRIPE_WEBHOOK_SECRET` in any
`VITE_` var or in `.env.local`; those are Supabase function secrets only (step 5).

## 7. Deploy the web app

1. `npm run build` (host usually runs this) → `dist/`.
2. Serve `dist/` over **HTTPS** and point your domain at it.
3. Add the deployed origin to Supabase → Auth → **URL Configuration** (site URL +
   redirect allow-list) so email links and OAuth redirects resolve.

## 8. Post-deploy smoke test (production, real browser)

1. Sign up → confirm email (if enabled) → sign in.
2. Complete onboarding/consent; add a child; add a care log, medication, court
   date, care-team contact — confirm each saves and reloads.
3. Confirm a second signup cannot see the first user's data.
4. If payments are on: buy Pro with a real card in a controlled test, confirm the
   plan flips and the child cap lifts, then cancel and confirm graceful downgrade.
5. Check the legal pages show **ABN 37 696 098 218** and a monitored support email.

## 9. Before marketing / taking money (human, see HUMAN_ACTIONS.md)

Lawyer review of Privacy/Terms + `/compliance`; trademark check on "KinCare";
GST-threshold check; confirm the published support mailbox is monitored;
re-check the Children's Online Privacy Code once the final text is registered.

---

### Rollback

The web app is static (`dist/`) — redeploy the previous build to roll back the
frontend. Migrations are additive and idempotent; **do not** hand-drop the
`profiles` column grants from 0005 (that would re-open the paywall bypass). Data
is never deleted on plan downgrade — entitlement simply closes.
