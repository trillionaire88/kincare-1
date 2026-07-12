# Substitute Decision-Maker (SDM) State Matrix — KinCare

**DRAFT FOR LEGAL REVIEW.** 12 July 2026. Instrument names and governing statutes differ across Australian states and territories; a Queensland EPOA is not the same instrument as the NSW or Victorian equivalent. KinCare records the role a family tells it, does not determine or verify legal authority, and never gates data access on a legal-authority claim — access runs on account ownership and (if a sharing model is built) the consent ledger.

## In-app note (implemented)

Shown when the `legal_rep` role is selected on the care-team form (`src/pages/Network.jsx`):

> KinCare records the role your family tells it and does not determine or verify legal authority. Instruments such as an enduring power of attorney or guardianship order differ between Australian states and territories.

## Matrix (for the lawyer to verify — names as at drafting)

| Jurisdiction | Enduring financial/personal instrument | Health/medical instrument | Tribunal-appointed | Statute (primary) |
|---|---|---|---|---|
| QLD | Enduring Power of Attorney (financial and/or personal/health) | Advance Health Directive | Guardian / administrator (QCAT) | Powers of Attorney Act 1998 (Qld); Guardianship and Administration Act 2000 (Qld) |
| NSW | Enduring Power of Attorney (financial only) | Enduring Guardian; Advance Care Directive (common law) | Guardian / financial manager (NCAT) | Powers of Attorney Act 2003 (NSW); Guardianship Act 1987 (NSW) |
| VIC | Enduring Power of Attorney (financial and personal) | Medical Treatment Decision Maker; Advance Care Directive | Guardian / administrator (VCAT) | Powers of Attorney Act 2014 (Vic); Medical Treatment Planning and Decisions Act 2016 (Vic) |
| SA | Enduring Power of Attorney (financial) | Advance Care Directive (incorporates former enduring guardian) | Guardian / administrator (SACAT) | Powers of Attorney and Agency Act 1984 (SA); Advance Care Directives Act 2013 (SA) |
| WA | Enduring Power of Attorney (financial) | Enduring Power of Guardianship; Advance Health Directive | Guardian / administrator (SAT) | Guardianship and Administration Act 1990 (WA) |
| TAS | Enduring Power of Attorney (financial) | Enduring Guardian; Advance Care Directive | Guardian / administrator (TASCAT) | Powers of Attorney Act 2000 (Tas); Guardianship and Administration Act 1995 (Tas) |
| ACT | Enduring Power of Attorney (financial, personal and health in one instrument) | Health Direction | Guardian / manager (ACAT) | Powers of Attorney Act 2006 (ACT) |
| NT | Advance Personal Plan (replaced enduring powers for personal/health); Power of Attorney (financial) | Advance Personal Plan | Guardian / manager (NTCAT) | Advance Personal Planning Act 2013 (NT); Guardianship of Adults Act 2016 (NT) |

Note for KinCare's actual domain: for **children in statutory care**, authority typically flows from child-protection orders (e.g. custody/guardianship to the Chief Executive in Queensland under the Child Protection Act 1999) rather than the adult SDM instruments above. If a structured SDM/role field is added, include order-based authority categories for children — legal input required.

## Product rule

If structured SDM fields are ever added (role + state + instrument), the UI must always carry the in-app note above, and no access-control decision may hinge on the recorded instrument.
