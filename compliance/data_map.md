# Data Map — KinCare

**DRAFT FOR LEGAL REVIEW.** 12 July 2026. Describes only what the code in this repository actually collects and stores. Backing store: Supabase (managed PostgreSQL). Required hosting region: **ap-southeast-2 (Sydney)** — the project region is not derivable from the repo and must be verified in the Supabase dashboard (HUMAN_ACTIONS.md).

All tables have row-level security restricting every operation to the owning carer account (`user_id = auth.uid()`). There is no cross-account access path in the application.

| Data class | Table | Data subject | Entered by | Minor-linked | Notes |
|---|---|---|---|---|---|
| Carer account (email, name, plan, Stripe customer id, terms acceptance) | `profiles` | Carer | Carer / system | No | Created on signup; consent version + timestamp recorded |
| Child identity (names, DOB, place of birth, cultural background, faith, languages, photo, physical description) | `children` | Child | Carer | **Yes** | Third-party data subject; carer self-attests legal authority |
| Child health (blood type, allergies, chronic conditions, disability needs, Medicare number, GP, school, caseworker, agency) | `children` | Child | Carer | **Yes** | Health information — APP sensitive information |
| Medication record (name, prescribed amount, frequency, times, route, prescriber, stock) | `medications` | Child | Carer | **Yes** | Transcription of prescriber's instructions; display only |
| Medication administration events (given/refused, time, notes) | `medication_administrations` | Child | Carer | **Yes** | Health information |
| Daily care logs (sleep, eating, mood, school, events, concerns) | `daily_care_logs` | Child | Carer | **Yes** | |
| Health appointments (provider, dates, outcomes, referrals) | `health_appointments` | Child | Carer | **Yes** | Health information |
| Incidents (type, description, severity, responses, statutory reporting flags) | `incidents` | Child | Carer | **Yes** | May contain child-safety material |
| Court/legal (court, hearing dates, matter type, orders, representatives, outcomes) | `court_dates` | Child | Carer | **Yes** | |
| Contact visits (attendees, supervisor, child's emotional state, concerns) | `contact_visits` | Child + birth family | Carer | **Yes** | Records third parties (attendees) |
| Caseworker communications | `caseworker_notes` | Child + caseworker | Carer | **Yes** | |
| Life story, memory box, "things about me" | `life_story_chapters`, `memory_box_items`, `things_about_me` | Child | Carer | **Yes** | |
| Care team contacts (name, role incl. birth family and legal reps, organisation, phone, email, notes) | `care_team_contacts` | Third-party adults | Carer | No | Third-party data subjects; in-form collection notice shown |
| Household members (name, DOB, relationship, WWC number + expiry) | `household_members` | Household members (may be minors) | Carer | **Possible** | WWC details; in-form collection notice shown |
| Carer wellbeing (self-rating 1–10, sustainability flags, private notes) | `carer_wellbeing` | Carer | Carer | No | Private to the carer |
| Support requests / feedback | `support_requests`, `app_feedback` | Carer | Carer | No | |
| Deletion requests | `account_deletion_requests` | Carer | Carer | No | Pipeline not yet implemented — open item |
| Billing events (Stripe event ids only) | `stripe_events` | — | System | No | Idempotency ledger, no PII |

## Cross-border flows

| Recipient | What leaves the app | Country | Disclosed? |
|---|---|---|---|
| Supabase / AWS | All data above | Must be ap-southeast-2 (AU) — verify | Yes (privacy policy §4) |
| Stripe | Carer email, user id, plan, payment details (collected on Stripe-hosted checkout) | Stripe processes globally (US entity) | Privacy policy §6 mentions service providers generically — legal review should assess whether Stripe should be named and cross-border disclosure made explicit |

No analytics, advertising, error-tracking, push or email providers are integrated. RevenueCat is **not** in the codebase (contrary to the platform brief); it appears in the subprocessor register as "not engaged".

## Access

Only the owning carer account (via RLS) and holders of the Supabase service-role key (operators; used by the Stripe webhook for plan updates only) can access data. No admin UI exists.
