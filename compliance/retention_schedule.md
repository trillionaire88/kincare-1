# Retention Schedule — KinCare

**DRAFT FOR LEGAL REVIEW.** 12 July 2026.

## Current state (as built)

There is **no automated retention or deletion job in the codebase**. Data persists until the account deletion pipeline (not yet implemented) removes it. The privacy policy promises deletion on request within a reasonable period; the code currently only records the request (`account_deletion_requests`, status `pending`).

## Target schedule (to implement — specs referenced)

| Data | Retention | Trigger | Status |
|---|---|---|---|
| All carer and child records | Life of the account | Account deletion request → hard delete within 30 days | **Not implemented** — open item, needs a deletion pipeline (edge function + cascade) |
| Pre-acceptance invite profiles | 30 days unaccepted → auto-delete | n/a | **Not applicable** — no invite flow exists in this product (see FINDINGS.md §1). If a care-circle invite flow is built after scope confirmation, this rule is mandatory. |
| `account_deletion_requests` rows | 12 months after completion (evidence of compliance) | Scheduled job | Not implemented |
| `stripe_events` ids | 13 months (idempotency + dispute window) | Scheduled job (pg_cron) | Not implemented |
| Support requests / feedback | 24 months | Scheduled job | Not implemented |
| Auth logs (Supabase-managed) | Provider default | — | Document from Supabase dashboard |

## Notes for review

- Child-protection records may carry state-based minimum retention obligations that conflict with a carer's deletion request (e.g. records relevant to statutory reporting). The deletion pipeline design needs legal input before implementation — flagged in HUMAN_ACTIONS.md.
- Exported JSON files are downloaded to the carer's device and are outside our control; the export dialog states this.
