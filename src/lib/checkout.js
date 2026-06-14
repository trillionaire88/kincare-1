import { base44 } from '@/api/base44Client'

// ---------------------------------------------------------------------------
// Stripe checkout (client side).
//
// Stripe's recommended integration is Checkout Sessions: the SESSION must be
// created server-side with the SECRET key, and entitlement must be granted from
// the `checkout.session.completed` WEBHOOK — never from the post-redirect, which
// the user can skip by closing the tab.
//
// This app's backend is Base44, so the secret-key work lives in a Base44 backend
// function, NOT in this repo. This module calls that function and redirects to
// the Stripe-hosted Checkout URL it returns. If the function/keys aren't wired
// yet, it fails loudly — it NEVER simulates a successful payment.
//
// To go live you must (see reports' BLOCKERS):
//   1. Set VITE_STRIPE_PUBLISHABLE_KEY (publishable key — safe in the client).
//   2. Implement a Base44 backend function `createCheckoutSession` that uses the
//      Stripe SECRET key (server-side only) to create a Checkout Session and
//      returns its `url`.
//   3. Implement a Base44 webhook handler that verifies the signing secret and,
//      on `checkout.session.completed` / subscription events, sets the user's
//      `plan` / `subscription_status` (idempotently, keyed on the event id).
// ---------------------------------------------------------------------------

export const STRIPE_PUBLISHABLE_KEY = import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY || ''

export const isStripeConfigured = () => Boolean(STRIPE_PUBLISHABLE_KEY)

/**
 * Start checkout for a plan. Returns nothing on success (it redirects).
 * Throws a clear Error if checkout isn't configured yet — callers should surface
 * this to the user rather than pretend the purchase succeeded.
 */
export async function startCheckout(planId) {
  if (!isStripeConfigured()) {
    throw new Error(
      'Payments are not configured yet. Set VITE_STRIPE_PUBLISHABLE_KEY and the Base44 checkout function. See PRODUCTION_READINESS_REPORT.md.',
    )
  }

  // Base44 backend function creates the Checkout Session with the secret key.
  const fn = base44?.functions?.createCheckoutSession
  if (typeof fn !== 'function') {
    throw new Error(
      'Checkout backend function `createCheckoutSession` is not deployed on Base44 yet.',
    )
  }

  const result = await fn({
    plan: planId,
    currency: 'aud',
    successUrl: `${window.location.origin}/settings?checkout=success`,
    cancelUrl: `${window.location.origin}/pricing?checkout=cancelled`,
  })

  const url = result?.url || result?.data?.url
  if (!url) {
    throw new Error('Checkout session did not return a redirect URL.')
  }
  // Stripe-hosted Checkout page handles all card data (PCI-safe: we never touch it).
  window.location.assign(url)
}
