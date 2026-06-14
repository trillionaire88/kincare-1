// ---------------------------------------------------------------------------
// Subscription plans & feature gating.
//
// Model: freemium. KinCare supports vulnerable children, so the Free tier is
// deliberately useful (full record-keeping for one child). Paid tiers lift the
// child limit and add priority support — these are REAL, enforceable differences.
//
// IMPORTANT: every feature listed here must actually exist in the app. We gate
// on the number of children (a real, enforceable limit), not on fabricated
// features. Client-side gating is UX only — the authoritative limit must also be
// enforced server-side (Postgres RLS + the Stripe webhook that sets the plan).
//
// All prices are in AUD (per the project's currency standard).
// ---------------------------------------------------------------------------

export const FREE = 'free'
export const PRO = 'pro'
export const ORG = 'org'

/** Number of children allowed by each plan. Infinity = unlimited. */
export const PLAN_LIMITS = {
  [FREE]: { maxChildren: 1 },
  [PRO]: { maxChildren: Infinity },
  [ORG]: { maxChildren: Infinity },
}

export const PLANS = [
  {
    id: FREE,
    name: 'Free',
    priceAud: 0,
    period: 'forever',
    priceLabel: 'A$0',
    blurb: 'Everything one carer needs to keep a complete record for a child.',
    cta: 'Get started',
    features: [
      'Records for 1 child',
      'Daily care logs (wellbeing, sleep, eating, mood, school)',
      'Medications, health appointments & incidents',
      'Court dates & contact visits',
      'Life Story chapters & Memory Box',
      'Care network & household contacts',
      'Export all your data (JSON)',
    ],
  },
  {
    id: PRO,
    name: 'Pro',
    priceAud: 7,
    period: 'month',
    priceLabel: 'A$7',
    priceSuffix: '/month',
    annualAud: 70,
    annualLabel: 'A$70/year',
    blurb: 'For carers supporting more than one child in their home.',
    cta: 'Upgrade to Pro',
    highlighted: true,
    features: [
      'Everything in Free',
      'Unlimited children',
      'Priority email support',
    ],
  },
  {
    id: ORG,
    name: 'Organisation',
    priceAud: null, // custom / contact sales — no fabricated price
    period: 'custom',
    priceLabel: 'Let’s talk',
    blurb: 'For foster & kinship agencies and NGOs supporting many carers.',
    cta: 'Contact us',
    features: [
      'Everything in Pro',
      'Volume licensing for your carers',
      'Onboarding & priority support',
    ],
  },
]

/** Look up a plan definition by id, defaulting to Free for unknown/empty values. */
export function getPlan(planId) {
  return PLANS.find((p) => p.id === planId) || PLANS[0]
}

/** Resolve the limits for a plan id (defaults to Free). */
export function planLimits(planId) {
  return PLAN_LIMITS[planId] || PLAN_LIMITS[FREE]
}

/**
 * Can a user on `planId` add another child given they already have `currentCount`?
 * Pure + side-effect free so it is unit-testable and reusable on a server.
 */
export function canAddChild(planId, currentCount) {
  const count = Number.isFinite(currentCount) ? currentCount : 0
  return count < planLimits(planId).maxChildren
}

/** True when this plan has no child cap. */
export function isUnlimited(planId) {
  return planLimits(planId).maxChildren === Infinity
}
