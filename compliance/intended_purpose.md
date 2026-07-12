# Intended Purpose — KinCare

**DRAFT FOR LEGAL REVIEW.** Prepared 12 July 2026 for Every Voice Pty Ltd. Describes the product as built in this repository.

## Statement of intended purpose

KinCare is a record-keeping and coordination tool for adult kinship and foster carers in Australia. It lets a carer keep one portable record per child in their care: daily care logs, the medication record as prescribed by the child's doctor, health appointments, incidents, court dates, contact visits, caseworker notes, the child's life story, the care network contact list, and the carer's own private wellbeing check-ins.

KinCare is a communication and workflow tool. It stores, displays, reminds and exports. It does not diagnose, treat, monitor, alleviate or predict any disease or condition, and it makes no clinical decision of any kind.

## Communication/workflow exclusion rationale

KinCare relies on the exclusion for software that only provides communication, record-keeping and workflow support and does not meet the definition of a medical device under the Therapeutic Goods Act 1989 and the TGA's guidance on software-based medical devices (clinical decision support and "software as a medical device" boundaries). Specifically:

- Medication data is a **transcription of the prescriber's instructions**, entered and displayed verbatim. The app performs no dose calculation, no schedule generation from clinical rules, no interaction checking, and no titration or adjustment logic. The only computation on medication data is a stock-count threshold reminder (fewer than 7 / fewer than 3 units left), which is inventory arithmetic, not clinical logic.
- No scoring of any person's health occurs. The carer wellbeing check-in stores the adult carer's own self-selected 1–10 rating and free text; the app attaches no computation, interpretation, banding advice or triage to it beyond colour display of the number the carer chose.
- No condition-based suggestions, recommendations, assessments or alerts are generated.

## Prohibition list (enforced)

The following are prohibited in KinCare code and copy, and CI fails on the associated terms via `scripts/claims-lint.mjs`:

1. Clinical task generation of any kind.
2. Medication logic of any kind: dose calculation, interaction checking, schedule derivation, adherence scoring.
3. Carer-burden or any other scoring, banding or assessment of a person.
4. Condition-based suggestions or recommendations.
5. Health-outcome claims in marketing or paywall copy.

Banned stems (case-insensitive, user-facing copy in `src/`): interaction(s), dose(s), dosage(s), score(s)/scoring, recommend(ed/ation/s), assess(es/ed/ment/s). Display of stored record fields (e.g. the `dose` column value the prescriber wrote) is permitted; the words may not appear in copy.

## Open question for legal review

Confirm the exclusion analysis above against the current TGA guidance on excluded software, and confirm the low-stock reminder and wellbeing self-rating remain outside the medical-device boundary.
