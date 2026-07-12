# COMPLIANCE_REPORT.md — KinCare

Date: 12 July 2026. Branch: `auto/elevate-20260615-0631`. Every Voice Pty Ltd, Brisbane. All legal artefacts referenced here are **DRAFT FOR LEGAL REVIEW**; nothing in this report is legal advice or a security certification.

---

## ⚠️ DECISION REQUIRED FIRST: SCOPE DIVERGENCE

The platform brief describes KinCare as an informal care-team coordinator with care circles, invites, MedStack record display and a suite-wide Family Plan ($14.99/month, RevenueCat + Apple/Google IAP + Stripe). **The codebase is a different product**: a single-carer kinship/foster care record keeper, single-owner data model (no sharing, no invites), Stripe-only Pro plan at A$7/month or A$70/year. Per the brief's own rule, this pass aligned all documentation to the code and recorded the divergence in FINDINGS.md §1. **Jeremy must formally confirm KinCare's scope before the care-circle, invite, or Family Plan work is built.** The brief's invite-consent, pre-acceptance auto-delete and family-plan requirements are documented as specs conditioned on that decision (compliance/consent_framework.md §4, compliance/retention_schedule.md).

---

## What was done this pass

### Code changes

1. **Stripe billing fixes** (`supabase/functions/`):
   - `create-checkout-session`: now sets `subscription_data.metadata` (user_id, plan) so subscription lifecycle events can resolve the user. Previously cancellations/downgrades silently no-oped.
   - `stripe-webhook`: persists `profiles.stripe_customer_id` on checkout completion; falls back to customer-id lookup when metadata is absent; handles `invoice.payment_failed` (status `past_due`, plan retained pending Stripe dunning). Signature verification and event-id idempotency were already present and remain.
   - Downgrade remains graceful: plan flips to `free`, no data is ever deleted.
2. **TGA boundary enforcement**: new `scripts/claims-lint.mjs` (run via `npm run lint:claims` and CI) fails on banned stems (interaction, dose/dosage, score, recommend, assess) in `src/` copy, exempting display of stored record fields. All nine pre-existing occurrences in UI copy were reworded ("Dose *" → "Amount (as prescribed) *", "doses remaining" → "units remaining", etc.). Verified: lint fails on the pre-fix tree (9 hits), passes now.
3. **Third-party data subject notices**: collection notices added to the Add Care Team Member and Add Household Member forms (the people whose data is entered never see the app; the carer is told to inform them and how they can seek access/correction/removal).
4. **SDM label**: a plain note now appears when the `legal_rep` role is selected — KinCare records the role the family tells it, does not determine or verify legal authority, and instruments differ by state. Access control never keyed on legal-authority claims (and still does not).
5. **Data export completed**: export now includes medication administrations, caseworker notes, care team contacts, household members, things-about-me and wellbeing check-ins (previously omitted).
6. **CI**: `.github/workflows/ci.yml` runs claims lint, ESLint, typecheck, tests and build on every push/PR.

### Documentation (all new, all DRAFT FOR LEGAL REVIEW)

- `FINDINGS.md` — Phase 0 recon and scope divergence.
- `compliance/intended_purpose.md` — informal care record-keeping, TGA communication/workflow exclusion rationale, prohibition list.
- `compliance/data_map.md` — every data class, minor-flagged, cross-border flows.
- `compliance/retention_schedule.md` — current state (no automated retention) and target schedule incl. the 30-day pre-acceptance rule for any future invite flow.
- `compliance/subprocessor_register.md` — Supabase and Stripe with exactly what each receives; RevenueCat/stores explicitly "not engaged".
- `compliance/breach_response.md` — NDB-scheme plan tuned to child-safety harm.
- `compliance/consent_framework.md` — implemented clickwrap (versioned, recorded), third-party notices, and the required invitee consent text for the future flow.
- `compliance/adm_inventory.md` — full ADM inventory ahead of 10 December 2026 (finding: no profiling or ADM of substance exists).
- `compliance/sdm_state_matrix.md` — state-by-state instrument names, the in-app note, and the child-protection-order caveat.
- `compliance/childrens_code_readiness.md` — readiness checklist; children are data subjects, not users.
- `HUMAN_ACTIONS.md` — everything requiring Jeremy.

## Platform-baseline status (honest ledger)

| Baseline item | Status |
|---|---|
| Deny-all/owner-only RLS on every table | **In place** in migrations (owner-scoped policies on all 18 domain tables; `stripe_events` service-role only). RLS behavioural tests against a live database: **not run** (no project credentials in this environment). |
| Consent-gated onboarding, versioned legal screens | In place (clickwrap + `terms_version` recorded). Re-consent on version bump: not built. |
| Deletion, correction, JSON export | Export: complete as of this pass. Correction: in-app editing covers it. **Deletion: stub** — request is recorded, nothing deletes. Open item; pipeline needs legal input on child-record retention conflicts. |
| PDF export | Not built (JSON only). |
| Append-only audit log | **Not built.** Requires schema addition — deferred pending scope confirmation. |
| No third-party analytics / ad SDKs; PII-scrubbed error tracking | Compliant by absence: none integrated (also means no error tracking at all). |
| Generic push/email payloads | No push or email sending exists; rule recorded for when one is added. |
| TLS, security headers, rate limiting | TLS: hosting-level (Supabase/host). Security headers and rate limiting: **not configured in repo** — depends on the (undecided) deployment host. Open item. |
| Dependency audit | `npm audit` status not re-run this pass; CI does not yet include it. |
| Retention job | Not built (see retention_schedule.md). |
| ADM inventory before 10 Dec 2026 | Done (adm_inventory.md). |
| WCAG 2.2 AA | Not audited this pass. Open item. |
| Region ap-southeast-2, backups/PITR, environment separation | Not verifiable from the repo; verification steps in HUMAN_ACTIONS.md. Secrets scan of tree + git history: clean (placeholders only). |

## Revenue status vs brief

Family Plan / RevenueCat / IAP / entitlement propagation to other suite apps: **not built** (scope divergence, above). Current Stripe scaffold: pricing AUD, GST-inclusive language on the Pricing page, cancellation path stated, webhook verified + idempotent, graceful downgrade, no iOS anti-steering exposure (web-only product). ACL auto-renewal disclosure wording on the paywall: flagged for the lawyer.

## Verification

`npm run lint:claims`, `npm run lint`, `npm run typecheck`, `npm test`, `npm run build` — all green at the final commit on this branch (see git log). Webhook idempotency/signature behaviour is covered by code review only in this environment; live `stripe listen` replay testing requires Stripe keys (HUMAN_ACTIONS.md).

## Open items (full list in HUMAN_ACTIONS.md)

Scope confirmation; deletion pipeline design (legal input on child-record retention); audit log; server-side plan-limit enforcement; re-consent flow; security headers + rate limiting at the chosen host; dependency audit in CI; WCAG audit; ABN discrepancy (legal pages say ABN 86 768 265 615, brief says 37 696 098 218); Supabase region/backup/PITR verification; live Stripe webhook tests; Children's Code re-review after registration.
