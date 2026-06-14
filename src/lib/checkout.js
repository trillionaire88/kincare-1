import { api } from '@/api/client'

// ---------------------------------------------------------------------------
// Stripe checkout (client side).
//
// Stripe's recommended integration is Checkout Sessions: the SESSION is created
// server-side with the SECRET key (here, a Supabase Edge Function), and the
// entitlement is granted from the `checkout.session.completed` WEBHOOK — never
// from the post-redirect, which the user can skip by closing the tab.
//
// This module calls the `create-checkout-session` edge function and redirects to
// the Stripe-hosted Checkout URL it returns. If keys/function aren't wired yet,
// it fails loudly — it NEVER simulates a successful payment.
//
// To go live (see reports' BLOCKERS):
//   1. Set VITE_STRIPE_PUBLISHABLE_KEY (publishable key — safe in the client).
//   2. Deploy the `create-checkout-session` edge function with STRIPE_SECRET_KEY
//      (server-side only) — see supabase/functions/create-checkout-session.
//   3. Deploy the `stripe-webhook` edge function with STRIPE_WEBHOOK_SECRET that
//      verifies signatures and, on completion/subscription events, sets the
//      user's `plan` / `subscription_status` idempotently (keyed on event id).
// ---------------------------------------------------------------------------

export const STRIPE_PUBLISHABLE_KEY = import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY || ''

export const isStripeConfigured = () => Boolean(STRIPE_PUBLISHABLE_KEY)

/**
 * Start checkout for a plan. Redirects to Stripe on success.
 * Throws a clear Error if checkout isn't configured — callers must surface this
 * rather than pretend the purchase succeeded.
 */
export async function startCheckout(planId) {
  if (!isStripeConfigured()) {
    throw new Error(
      'Payments are not configured yet. Set VITE_STRIPE_PUBLISHABLE_KEY and deploy the checkout edge function. See PRODUCTION_READINESS_REPORT.md.',
    )
  }

  const result = await api.functions.invoke('create-checkout-session', {
    plan: planId,
    currency: 'aud',
    successUrl: `${window.location.origin}/settings?checkout=success`,
    cancelUrl: `${window.location.origin}/pricing?checkout=cancelled`,
  })

  const url = result?.url
  if (!url) {
    throw new Error('Checkout session did not return a redirect URL.')
  }
  // Stripe-hosted Checkout handles all card data (PCI-safe: we never touch it).
  window.location.assign(url)
}
