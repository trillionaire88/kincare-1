# Subprocessor Register — KinCare

**DRAFT FOR LEGAL REVIEW.** 12 July 2026. Lists exactly what each processor receives, per the code in this repository.

| Subprocessor | Engaged? | What it receives | Region | Purpose |
|---|---|---|---|---|
| Supabase (on AWS) | Yes | All application data (see data_map.md): carer account, child identity and health records, court records, third-party contacts, wellbeing notes. Auth credentials (hashed by Supabase Auth). | Must be ap-southeast-2 — verify in dashboard | Database, auth, edge functions |
| Stripe | Yes (dormant until keys are set) | Carer email (`customer_email`), Supabase user id (`client_reference_id`, `metadata.user_id`), plan id, and payment card details collected directly on Stripe-hosted Checkout (card data never touches our systems). Webhooks return subscription status. | Global (US entity) | Subscription billing, AUD |
| RevenueCat | **No — not engaged.** Named in the platform brief but absent from the codebase. Add to this register with exact data flows if/when store billing is built. | — | — | — |
| Apple App Store / Google Play | **No — not engaged.** No mobile store build exists in this repo (web PWA only). | — | — | — |
| Analytics / advertising / error tracking / email / push providers | **None.** No third-party analytics, ad SDK, error tracker, email or push service is integrated. | — | — | — |

Review obligation: update this register and the privacy policy before engaging any new processor. Engaging a processor is a human decision (HUMAN_ACTIONS.md).
