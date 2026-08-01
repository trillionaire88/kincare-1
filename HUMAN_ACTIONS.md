# HUMAN_ACTIONS.md — KinCare

Actions only a human (Jeremy / Every Voice Pty Ltd) can take. Date: 12 July 2026.

## Decisions blocking further build work

1. **Confirm KinCare's formal scope.** The investor-deck framing (care circles, invites, MedStack display, suite Family Plan) does not match the built product (single-carer record keeper, Stripe Pro A$7/month). Everything conditioned on this: invite flow + invitee consent + 30-day pre-acceptance auto-delete; Family Plan pricing and member linking; RevenueCat/IAP; entitlement propagation to other suite apps; audit log and per-child authority record schema changes.
2. **Resolve the ABN discrepancy.** Legal pages state "Every Voice Proprietary Limited (ABN 86 768 265 615)"; the platform brief states ABN 37 696 098 218. Confirm the correct legal entity and ABN; the legal pages and config will then be updated in one pass.
3. **Deletion pipeline policy.** Decide (with the lawyer) how account deletion interacts with any minimum retention obligations for child-protection-relevant records, then the hard-delete pipeline can be built.

## Accounts and infrastructure

4. Verify the Supabase project is in **ap-southeast-2**, document backup/PITR settings, and set up separate dev/prod projects (environment separation). Confirm the service-role key has never been exposed client-side (repo is clean).
5. Stripe production account under Every Voice Pty Ltd: create products/prices (Pro A$7 month, A$70 year, AUD), set `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `STRIPE_PRICE_PRO` as Supabase secrets and `VITE_STRIPE_PUBLISHABLE_KEY` in the web env; then run live-mode-off webhook tests (`stripe listen`) covering checkout completion, cancellation, payment failure and duplicate event replay.
6. If (and only if) the Family Plan scope is confirmed: Apple Developer organisation account (D-U-N-S), Google Play Console organisation account, and RevenueCat account under Every Voice; add each to the subprocessor register with exact data flows before integration.
7. Confirm the `everyvoicedirector@outlook.com` (privacy/legal/security) and `voicetoaction@outlook.com` (support/help/billing) mailboxes exist and are monitored — they are the published contacts, set in `src/config/app.js`.

## Legal review packet (all DRAFT FOR LEGAL REVIEW)

8. Engage a qualified Australian lawyer to review: Privacy Policy and Terms (in-app — the internal review banners and `[VERIFY-LEGAL]` notes have been removed from those user-facing pages, so this item is the only remaining record that the review is outstanding; the children's-data sections still need specific advice), and the nine documents in `/compliance` — especially the TGA exclusion rationale (intended_purpose.md), APP 5 sufficiency of the third-party collection notices (consent_framework.md §2), the deletion/retention conflict (retention_schedule.md), SDM matrix accuracy (sdm_state_matrix.md), and ACL auto-renewal wording for the paywall.
9. **Trademark search "KinCare".** Existing Australian care brands use similar marks; expect a clash and prepare a fallback name before store submission or marketing spend.
10. **GST registration check** for Every Voice Pty Ltd against the A$75,000 turnover threshold; pricing copy currently says "GST inclusive where applicable".
11. **Children's Online Privacy Code**: once the OAIC registers the final text (due by 10 December 2026), re-run `compliance/childrens_code_readiness.md` and implement any gaps.

## Engineering items awaiting the decisions above

- Append-only audit log; per-child authority/consent record; server-side enforcement of plan limits; re-consent flow on terms version bump; retention jobs (pg_cron); security headers + rate limiting at the chosen host; `npm audit` gate in CI; PDF export; WCAG 2.2 AA audit; RLS behavioural tests against a live project.
