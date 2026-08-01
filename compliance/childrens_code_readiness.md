# Children's Online Privacy Code Readiness — KinCare

**DRAFT FOR LEGAL REVIEW.** 12 July 2026. The OAIC is required to register the Children's Online Privacy Code by 10 December 2026. Re-review this file against the final registered text (HUMAN_ACTIONS.md).

KinCare's position is unusual: children are **data subjects, not users**. The service is used by adult carers; children never hold accounts or see the interface.

## Readiness checklist

| Requirement (anticipated) | Status | Evidence / gap |
|---|---|---|
| Under-18 profiles only under a responsible adult account holder | **Met by architecture** | Child records exist only inside an adult carer's account (`children.user_id = auth.uid()`); no child-facing signup exists. Carer self-attests legal authority at onboarding and on the add-child form. |
| No behavioural profiling of minors | **Met by absence** | No analytics, no profiling, no inference anywhere (see adm_inventory.md). CI claims-lint blocks scoring/assessment features. |
| No marketing surfaces shown against a minor's profile | **Met** | The only commercial surface is the carer-facing Pricing page/upgrade prompt tied to the carer's plan, not to any child profile. No ads, no offers keyed to child data. Keep it this way: any future paywall must key off the account, never a child record. |
| Minor-linked data flagged in the data map | **Done** | compliance/data_map.md flags every minor-linked table. |
| Parental/guardian consent record for any under-18 profile | **Gap — specced, not built** | Today the attestation is a checkbox with no per-child record. Spec: add `authority_attested_at`, `authority_basis` (e.g. parental responsibility, kinship placement, foster placement, court order), `attested_by` to `children`; capture at child creation; export it; show it on the child profile. Schema change — build after Jeremy confirms scope. |
| Best-interests design, data minimisation | Partially evidenced | Fields are care-record oriented; DOB is required for a child record (legitimate for care coordination). Review whether any collected child field is unnecessary. |
| Child's own access/erasure rights as they mature | **Open question for legal** | A child (or a person formerly in care) may seek access to or deletion of records about them held in a former carer's account. No mechanism exists; process must be defined. |

## Actions before 10 December 2026

1. Review the registered Code text and re-run this checklist (human action).
2. Build the per-child authority/consent record (after scope confirmation).
3. Add the ADM transparency statement to the privacy policy (adm_inventory.md).
4. Settle the children's-privacy wording with the lawyer: Privacy Policy §9 (Children's Privacy) and Terms §6 (Children's Data Notice). The earlier `[VERIFY-LEGAL]` markers were removed from those user-facing pages, so this item is the record.
