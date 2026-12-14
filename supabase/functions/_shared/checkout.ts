// Shared rules for the create-checkout-session edge function.
//
// Pure helpers (no Deno APIs) so they can be unit-tested with Vitest.

export type BillingProfile = {
  plan?: string | null
  subscription_status?: string | null
  stripe_customer_id?: string | null
} | null | undefined

// Statuses the webhook writes while a subscription can still bill the carer.
const LIVE = new Set(['active', 'trialing', 'past_due', 'unpaid'])

/**
 * A carer who already has a live paid subscription must not be sent through
 * checkout again: Stripe would happily start a second subscription and bill
 * them twice. Returns an error message, or null when checkout may go ahead.
 */
export function checkoutBlockReason(profile: BillingProfile): string | null {
  if (profile && profile.plan && profile.plan !== 'free' && LIVE.has(String(profile.subscription_status))) {
    return 'You already have an active subscription.'
  }
  return null
}

/**
 * Reuse the carer's existing Stripe customer when we have one, so every
 * subscription sits under the one customer (and account deletion can find and
 * cancel it). Only fall back to an email for a first-time subscriber.
 */
export function customerParams(profile: BillingProfile, email: string | undefined):
  { customer: string } | { customer_email?: string } {
  const id = profile?.stripe_customer_id
  if (typeof id === 'string' && id.startsWith('cus_')) return { customer: id }
  return email ? { customer_email: email } : {}
}
