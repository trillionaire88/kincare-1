# SHIP_CHECKLIST.md — How to take KinCare live

Plain-English steps for the owner. The **app code is finished and builds cleanly**
(the Base44 backend has been fully replaced with Supabase, and payments use Stripe
in Australian dollars). What is left is not coding — it is creating a few online
accounts, copying some keys into settings, and getting a lawyer's sign-off. Work
through the sections in order. You do **not** need to write any code for any of this.

Anything marked **(must do)** is required before real customers can sign up or pay.
Anything marked **(get legal advice)** should be checked by an Australian lawyer.

---

## 1. Set up the database & login (Supabase) — (must do)

KinCare stores its data in a service called **Supabase**.

1. Create a Supabase account and a **new project**. Choose the **Sydney region
   (ap-southeast-2)** so children's data stays in Australia.
2. In the project's **SQL editor**, run the setup files in this repo in order:
   the four files in `supabase/migrations/` (0001, 0002, 0003, 0004). This creates
   all the tables and the security rules that keep each carer's data private to them.
3. Turn on **email login** in Supabase (Authentication → Providers → Email).
4. From Supabase → Project Settings → API, copy two values:
   the **Project URL** and the **anon public key**. You'll paste these in step 3 below.
5. In Supabase, turn on **Point-in-Time Recovery / backups** so data can be restored.

## 2. Set up payments (Stripe) — (must do, only if you charge for the Pro plan)

KinCare's paid "Pro" plan is A$7/month or A$70/year, billed through **Stripe**.

1. Create a **Stripe account** under your business (Every Voice Pty Ltd).
2. In Stripe, create one **product** ("KinCare Pro") with two **prices** in
   **AUD**: A$7 recurring monthly and A$70 recurring yearly.
3. Collect three secret values from Stripe: your **Secret key**, the **Webhook
   signing secret** (created in the next step), and the **Price ID** for the Pro plan.
4. Deploy the two included payment functions to Supabase (from a terminal, using
   the Supabase CLI): `create-checkout-session` and `stripe-webhook`
   (they live in `supabase/functions/`). Store the three Stripe secrets against
   them using `supabase secrets set` — names are listed in `.env.example`.
5. In Stripe, add a **webhook** pointing at your deployed `stripe-webhook` function
   URL, subscribing to checkout and subscription events. Paste its signing secret
   back into the secret from step 3.
6. Test with Stripe's **test cards** before going live: buy a plan, cancel it, and
   trigger a failed payment — confirm the customer's plan updates correctly.

> If you are **not** charging money at launch, you can skip section 2. The app runs
> fine on the free tier (1 child); the upgrade button simply shows a clear
> "payments not configured yet" message instead of pretending to charge.

## 3. Connect the website to the accounts above — (must do)

1. Copy the file `.env.example` to a new file called `.env.local`.
2. Fill in the values you collected: the Supabase **URL** and **anon key** (step 1),
   and the Stripe **publishable key** (step 2, if using payments). Every variable
   is listed with a comment explaining it. **Never** put "secret" keys in this file.
3. When you host the site (e.g. Vercel, Netlify, or Cloudflare Pages), enter the same
   values in that host's "environment variables" settings.

## 4. Publish the website

1. Build the site (a developer or your host does this with `npm run build`); it
   produces a `dist/` folder that is the finished website.
2. Point your domain at the host. Make sure the site is served over **https**.

---

## Business & legal to-dos (get legal advice)

These do not block the app from running technically, but they **do** matter before
you market it or take money. They are copied from `HUMAN_ACTIONS.md`, which has more
detail.

- **Confirm the ABN.** The app's legal pages show *Every Voice Proprietary Limited,
  ABN 37 696 098 218* (owner-confirmed). It is set in one place (`src/config/app.js`)
  and can be corrected in minutes if it ever changes.
- **Confirm the support email.** The app publishes `voicetoaction@outlook.com` (support,
  help, billing) and `everyvoicedirector@outlook.com` (security, privacy, legal) as its
  contacts. Make sure both mailboxes exist and are monitored.
- **Lawyer review** of the in-app Privacy Policy and Terms and the documents in the
  `/compliance` folder — especially anything about **children's data**, the health
  disclaimers, and the auto-renewing subscription wording. The internal
  "draft for legal review" banners no longer appear on the in-app pages, so this
  checklist and `HUMAN_ACTIONS.md` are the only record that the review is still owed.
- **Trademark check** on the name "KinCare" (other Australian care brands use similar
  names — have a backup name ready).
- **GST registration** check for your business against the A$75,000 threshold.
- **Children's Online Privacy Code** — re-check once the final Australian code is
  registered (expected December 2026).

---

## What was deliberately NOT built (needs a decision first)

An internal brief described a bigger product (shared "care circles", family
invites, a Family Plan, and app-store billing). The app that exists is a
**single-carer record keeper** — one carer privately owns their records. Those
larger features were **not** built because they need a business decision first, plus
Apple/Google/RevenueCat accounts. This is not a bug; it is a scope choice recorded
in `FINDINGS.md` and `HUMAN_ACTIONS.md`. Decide whether you want the bigger product
before commissioning that work.

A few smaller items also wait on your decisions (a full "delete my account" data
wipe depends on how long child-protection records must legally be kept; server-side
enforcement of the plan limit; an audit log). None stop the app from working today.

---

## Quick health check (for a developer)

All of these pass right now in this repo:

```
npm install
npm run build      # produces dist/  — succeeds
npm run lint       # clean
npm run typecheck  # clean
npm run test       # 42 tests pass
```
