# Automated Decision-Making (ADM) Inventory — KinCare

**DRAFT FOR LEGAL REVIEW.** 12 July 2026. Prepared ahead of the Privacy Act ADM transparency obligations commencing 10 December 2026.

Inventory of every automated computation in the codebase that could be characterised as a decision affecting an individual:

| # | Mechanism | Location | Input | Effect on a person | ADM assessment |
|---|---|---|---|---|---|
| 1 | Medication low-stock reminder | `src/components/home/AlertsUpcoming.jsx` | `stock_count` (carer-entered) < 7 / < 3 | Shows a reminder card to the carer | Inventory arithmetic; no legal or similarly significant effect. Include in ADM transparency statement as a disclosed automation. |
| 2 | Upcoming-event windows (appointments, hearings, visits within 7 days; WWC expiry within 60 days) | `AlertsUpcoming.jsx`, `Network.jsx` | Dates entered by the carer | Display ordering/highlighting | Date comparison only; not ADM in substance. |
| 3 | Plan gating (child limit on Free plan) | `src/lib/plans.js`, `useEntitlements.js`, `AddChildDialog.jsx` | `profiles.plan` | Blocks adding a second child until upgrade | Deterministic entitlement rule from the purchased plan; disclose in terms. Not profiling. |
| 4 | Stripe webhook plan updates | `supabase/functions/stripe-webhook` | Stripe subscription status | Sets plan/subscription status | Payment-state mirror; disclose in billing terms. |
| 5 | Wellbeing rating colour display | `Network.jsx` | Carer's self-selected 1–10 rating | Colours the number the carer chose | Display formatting of self-report; no computation about the person. |

**There is no profiling, no inference, no ranking of people, no machine learning, and no decision made about a child by the software.** No ADM uses information about a minor beyond displaying what the carer typed.

Obligation before 10 December 2026: publish an ADM transparency statement in the privacy policy covering items 1, 3 and 4, and re-run this inventory whenever a feature computes anything new from personal information.
