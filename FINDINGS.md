# FINDINGS.md — KinCare compliance pass (Phase 0 recon)

Date: 12 July 2026. Branch: `auto/elevate-20260615-0631`. All findings verified against the code in this repository, not documentation.

## 1. SCOPE DIVERGENCE (decision required — flagged in COMPLIANCE_REPORT.md)

The brief describes KinCare as "the informal care team coordinator": shared tasks around one cared-for person, a multi-member care circle with invites, display of the MedStack medication record, and the billing home of a suite-wide Family Plan ($14.99/month or $129/year, up to 8 linked members, RevenueCat + Apple/Google IAP + Stripe web).

The codebase is a different product: a **single-carer record keeper for kinship and foster carers**. One authenticated carer owns every row (RLS is strictly `user_id = auth.uid()`); there is **no care circle, no invite flow, no multi-user sharing, no RevenueCat or store billing, and no family plan**. Billing is Stripe-only with a Pro plan at A$7/month or A$70/year (unlimited children; Free = 1 child) and an Organisation contact-sales tier.

Per the brief's own rule, documentation in this pass is aligned to the code, and the divergence is recorded here and at the top of COMPLIANCE_REPORT.md. Jeremy must formally confirm the KinCare scope (HUMAN_ACTIONS.md item 1) before any care-circle/family-plan build begins. Consequences of the divergence:

- The brief's invite-flow requirements (APP 5 notice at first open, decline-and-erase, 30-day pre-acceptance auto-delete) **cannot attach to an invite flow that does not exist**. The equivalent risk in the real product is third-party data entered by the carer (care team contacts, household members, children) with no knowledge or notice to the data subject. Addressed in this pass with in-form collection notices; a full data-subject request path is documented in /compliance.
- The Family Plan / RevenueCat / IAP work (brief Phase 4) is **not built**. Building it requires the scope decision plus Apple/Google/RevenueCat accounts (human actions). The existing Stripe scaffold was hardened instead.
- "Display of the MedStack record" — there is no MedStack integration; KinCare holds its own medication records entered by the carer. Display-only, no medication logic (see §5).

## 2. Invite flow / who enters whose data

There is no invite mechanism. The carer enters all data about third parties into rows they own:
- `care_team_contacts`: name, role (incl. `birth_family`, `legal_rep`), organisation, phone, email, notes (src/pages/Network.jsx).
- `household_members`: full name, DOB, relationship, WWC number and expiry (Network.jsx).
- `children`: full identity, health, court, placement record (src/components/AddChildDialog.jsx).

Before this pass, no collection notice existed for care-team or household entry (children had a legal-authority self-attestation banner and an onboarding checkbox). Fixed: in-form notices added to both dialogs. Open: no in-app path for a third party to exercise access/correction/deletion except via support email; documented in `compliance/consent_framework.md`.

## 3. Under-18 handling

Child records (DOB required) are created solely under the carer's account; children never hold accounts. There is no age gating, no parental/guardian consent record, no behavioural profiling of anyone (no analytics at all), and no marketing surfaces. The Pricing/upgrade surface is shown to the carer, not against a child profile. Privacy policy §9 marks children's-data legal review as outstanding (`[VERIFY-LEGAL]`). Children's Online Privacy Code readiness is documented in `compliance/childrens_code_readiness.md`; a parental-responsibility/consent record per child profile is specced there, not built (schema change — needs scope confirmation).

## 4. Billing state (before this pass)

- Stripe Checkout via two Supabase edge functions; webhook verifies signatures and is idempotent via `stripe_events`.
- **Bug (fixed):** `create-checkout-session` set `metadata.user_id` on the Checkout Session only, not `subscription_data.metadata` — so `customer.subscription.updated/deleted` arrived without `user_id` and silently no-oped. Cancellations would never downgrade the profile.
- **Bug (fixed):** `invoice.payment_failed` was named in comments but unhandled. Now sets `subscription_status = 'past_due'` and leaves the plan for Stripe dunning to settle.
- **Bug (fixed):** `profiles.stripe_customer_id` was never written. Now persisted on `checkout.session.completed`, and used as a fallback to resolve users on subscription events.
- Downgrade is graceful by construction: plan flips to `free`, no data is deleted (only client-side gating of adding more children). Note: the child cap is **client-side UX only**; comments claiming RLS enforces it were wrong. Recorded as an open item (server-side enforcement is a schema/RLS change).
- No RevenueCat/IAP (see §1). Prices are AUD; Pricing page states GST-inclusive where applicable.

## 5. TGA boundary

No clinical logic exists: no dosing calculation, no interaction checking, no scoring of the child, no condition-based suggestions. The carer-wellbeing check-in stores a self-reported 1–10 rating (self-report, about the adult carer, no computation or advice attached). Banned-term copy ("Dose", "doses", "scores", "interactions", "recommend", "dosages") appeared in UI strings; all reworded this pass. `scripts/claims-lint.mjs` now fails CI on any banned stem in `src/` copy (identifiers/property access of stored data fields exempt — displaying the record is permitted). Verified: the lint fails on the pre-fix tree (9 hits) and passes after.

## 6. Substitute decision-maker labels

No EPOA/guardianship fields exist. `care_team_contacts.role` includes `legal_rep` (free label). Added this pass: a plain in-form note on the `legal_rep` role that KinCare records what the family tells it and does not determine or verify legal authority, and that instruments differ by state. Data access is not and never was gated on any legal-authority claim — access runs on account ownership (RLS). State-by-state instrument matrix documented in `compliance/sdm_state_matrix.md`.

## 7. Other material findings

- **Deletion is a stub.** "Delete My Account" only inserts a `pending` row into `account_deletion_requests`; nothing deletes data. Open item (destructive pipeline — human decision on process and timing).
- **Export was incomplete.** Omitted care team contacts, household members, caseworker notes, medication administrations, things-about-me and wellbeing. Fixed this pass.
- **No audit log, no retention job, no rate limiting, no push/email sending, no error tracking, no analytics or ad SDKs** (the last two are compliant by absence). Documented in /compliance with specs where warranted.
- **Entity inconsistency:** legal pages show ABN 86 768 265 615 for "Every Voice Proprietary Limited"; the brief states ABN 37 696 098 218. Flagged for human confirmation — not changed in code because the correct ABN must be verified by Jeremy.
- **Stale docs:** CLAUDE.md, COMPLETION_REPORT.md and AUTOCOMPLETE_LOG.md still describe the Base44 era; `PRODUCTION_READINESS_REPORT.md` is referenced by code comments but does not exist.
- **Hosting region unverified from the repo**: Supabase project ref/region is not committed (correctly — secrets/env are gitignored). Requirement (ap-southeast-2) recorded in `compliance/data_map.md` and HUMAN_ACTIONS.md.
- Secrets scan: no real Stripe secrets in tree or git history; the only `sk_test_/whsec_` matches are `xxx` placeholders in `.env.example` and doc comments.
