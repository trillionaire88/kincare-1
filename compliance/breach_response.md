# Data Breach Response Plan — KinCare

**DRAFT FOR LEGAL REVIEW.** 12 July 2026. Aligned to the Notifiable Data Breaches (NDB) scheme, Privacy Act 1988 (Cth) Part IIIC.

KinCare holds highly sensitive records about children (health, court, placement, identity). Treat any suspected breach involving child records as likely to meet the "serious harm" threshold until assessed otherwise.

## 1. Detect and contain (immediately)

- Sources of detection: Supabase auth/database logs, Stripe dashboard anomalies, user reports via Settings › Contact Support.
- Contain: rotate the exposed credential (Supabase service-role key, Stripe keys, webhook secret) via the Supabase/Stripe dashboards; revoke sessions if auth is implicated; disable the affected edge function if it is the vector.
- Preserve evidence: export relevant Supabase logs before they age out.

## 2. Assess (within 72 hours of detection, target)

- What tables/rows, how many carers and children, what data classes (use compliance/data_map.md).
- Whether RLS held (single-account exposure) or was bypassed (service-role key exposure = assume all data).
- Statutory test: is serious harm to any affected individual likely? For child records, weigh identity, location (school/GP), placement and birth-family conflict context — physical-safety harm, not just privacy harm.

## 3. Notify

- If serious harm is likely and not remediated: notify the OAIC (Notifiable Data Breach form) and affected carers as soon as practicable, and within 30 days of becoming aware at the latest.
- Content: what happened, what data, what we did, what the carer should do. Carers are the guardians-of-record for affected children; notification to the carer covers the child data subject — confirm this approach with legal.
- Where a breach involves records relevant to a child-protection agency, consider whether the relevant state agency should be informed — legal decision.

## 4. Review

- Root cause, fix, and an entry in this file's incident log below.

## Contacts

- Privacy officer: Jeremy Whisson, Every Voice Pty Ltd — legal@everyvoice.com.au (confirm mailbox exists: HUMAN_ACTIONS.md)
- OAIC: oaic.gov.au, 1300 363 992

## Incident log

| Date | Summary | NDB notified? | Outcome |
|---|---|---|---|
| — | none recorded | — | — |
