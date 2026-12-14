// Supabase Edge Function: create a Stripe Checkout Session (server-side).
//
// The SECRET key never reaches the client. The caller must be authenticated;
// we resolve their user from the JWT and create (or reuse) a Stripe customer.
// Prices are in AUD. Entitlement is granted by the webhook, NOT this redirect.
//
// Required secrets (set with `supabase secrets set ...`):
//   STRIPE_SECRET_KEY        - Stripe secret key (sk_test_… / sk_live_…)
//   STRIPE_PRICE_PRO         - Stripe Price id for the Pro plan (AUD, recurring)
//   SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, SUPABASE_ANON_KEY - injected by Supabase
import Stripe from 'https://esm.sh/stripe@16?target=deno'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import { corsHeadersFor, isAllowedRedirect, parseAllowedOrigins } from '../_shared/origins.ts'
import { checkoutBlockReason, customerParams } from '../_shared/checkout.ts'

// Optional secret ALLOWED_ORIGINS: comma-separated app origins (see _shared/origins.ts).
const ALLOWED_ORIGINS = parseAllowedOrigins(Deno.env.get('ALLOWED_ORIGINS'))

const PRICE_BY_PLAN: Record<string, string | undefined> = {
  pro: Deno.env.get('STRIPE_PRICE_PRO'),
}

Deno.serve(async (req) => {
  const cors = corsHeadersFor(req.headers.get('Origin'), ALLOWED_ORIGINS)
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })
  try {
    const secret = Deno.env.get('STRIPE_SECRET_KEY')
    if (!secret) throw new Error('STRIPE_SECRET_KEY not configured')
    const stripe = new Stripe(secret, { apiVersion: '2024-06-20' })

    // Identify the calling user from their Supabase JWT.
    const authHeader = req.headers.get('Authorization') ?? ''
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_ANON_KEY')!,
      { global: { headers: { Authorization: authHeader } } },
    )
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return new Response(JSON.stringify({ error: 'Not authenticated' }), { status: 401, headers: { ...cors, 'Content-Type': 'application/json' } })

    const { plan, successUrl, cancelUrl } = await req.json()
    const price = PRICE_BY_PLAN[plan]
    if (!price) throw new Error(`No Stripe price configured for plan "${plan}"`)
    // Never let a caller send Stripe's redirect to an arbitrary site.
    if (!isAllowedRedirect(successUrl, ALLOWED_ORIGINS) || !isAllowedRedirect(cancelUrl, ALLOWED_ORIGINS)) {
      throw new Error('Invalid return URL')
    }

    // Read billing state with the service role (these columns are webhook-owned).
    const admin = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
      { auth: { persistSession: false } },
    )
    const { data: profile } = await admin
      .from('profiles')
      .select('plan, subscription_status, stripe_customer_id')
      .eq('id', user.id)
      .maybeSingle()
    const blocked = checkoutBlockReason(profile)
    if (blocked) {
      return new Response(JSON.stringify({ error: blocked }), { status: 409, headers: { ...cors, 'Content-Type': 'application/json' } })
    }

    const session = await stripe.checkout.sessions.create({
      mode: 'subscription',
      line_items: [{ price, quantity: 1 }],
      currency: 'aud',
      ...customerParams(profile, user.email),
      client_reference_id: user.id,
      metadata: { user_id: user.id, plan },
      // Copy identity onto the Subscription object so later lifecycle events
      // (customer.subscription.updated/deleted) can resolve the user.
      subscription_data: { metadata: { user_id: user.id, plan } },
      success_url: successUrl,
      cancel_url: cancelUrl,
    })

    return new Response(JSON.stringify({ url: session.url }), {
      headers: { ...cors, 'Content-Type': 'application/json' },
    })
  } catch (err) {
    // Keep Stripe/config details in the function logs, not in the browser.
    console.error('create-checkout-session failed', err)
    const known = err?.message === 'Invalid return URL' ? 'Invalid return URL' : 'Checkout could not be started. Please try again.'
    return new Response(JSON.stringify({ error: known }), {
      status: 400,
      headers: { ...cors, 'Content-Type': 'application/json' },
    })
  }
})
