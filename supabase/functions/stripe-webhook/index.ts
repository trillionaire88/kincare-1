// Supabase Edge Function: Stripe webhook — the SOURCE OF TRUTH for entitlements.
//
// Verifies the signature, then grants/updates the user's plan on subscription
// lifecycle events. Idempotent: each Stripe event id is recorded once. Uses the
// SERVICE ROLE key (server-side only) to write to profiles past RLS.
//
// Required secrets:
//   STRIPE_SECRET_KEY, STRIPE_WEBHOOK_SECRET
//   SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY  (injected by Supabase)
//
// Configure in Stripe Dashboard -> Webhooks to send at least:
//   checkout.session.completed, customer.subscription.updated,
//   customer.subscription.deleted, invoice.payment_failed
import Stripe from 'https://esm.sh/stripe@16?target=deno'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const stripe = new Stripe(Deno.env.get('STRIPE_SECRET_KEY')!, { apiVersion: '2024-06-20' })
const admin = createClient(
  Deno.env.get('SUPABASE_URL')!,
  Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
)

async function alreadyProcessed(eventId: string): Promise<boolean> {
  // Dedup table: create table stripe_events (id text primary key, processed_at timestamptz default now());
  const { error } = await admin.from('stripe_events').insert({ id: eventId })
  // Unique violation => we have seen this event before.
  return Boolean(error && (error.code === '23505'))
}

async function setPlan(userId: string, plan: string, status: string, extra: Record<string, string> = {}) {
  if (!userId) return
  await admin.from('profiles').update({ plan, subscription_status: status, ...extra }).eq('id', userId)
}

// Fall back to looking the user up by their saved Stripe customer id when an
// event carries no user_id metadata (e.g. subscriptions created outside checkout).
async function userIdForCustomer(customerId: string | null | undefined): Promise<string> {
  if (!customerId) return ''
  const { data } = await admin.from('profiles').select('id').eq('stripe_customer_id', customerId).maybeSingle()
  return data?.id ?? ''
}

Deno.serve(async (req) => {
  const sig = req.headers.get('stripe-signature')
  const body = await req.text()
  let event: Stripe.Event
  try {
    event = await stripe.webhooks.constructEventAsync(
      body, sig!, Deno.env.get('STRIPE_WEBHOOK_SECRET')!,
    )
  } catch (err) {
    return new Response(`Webhook signature verification failed: ${err.message}`, { status: 400 })
  }

  if (await alreadyProcessed(event.id)) {
    return new Response('duplicate', { status: 200 })
  }

  switch (event.type) {
    case 'checkout.session.completed': {
      const s = event.data.object as Stripe.Checkout.Session
      const customerId = typeof s.customer === 'string' ? s.customer : s.customer?.id
      await setPlan(
        s.metadata?.user_id ?? s.client_reference_id ?? '',
        s.metadata?.plan ?? 'pro',
        'active',
        customerId ? { stripe_customer_id: customerId } : {},
      )
      break
    }
    case 'customer.subscription.updated': {
      const sub = event.data.object as Stripe.Subscription
      const active = sub.status === 'active' || sub.status === 'trialing'
      const userId = sub.metadata?.user_id || await userIdForCustomer(sub.customer as string)
      // Graceful downgrade: entitlement closes, data is never deleted.
      await setPlan(userId, active ? (sub.metadata?.plan ?? 'pro') : 'free', sub.status)
      break
    }
    case 'customer.subscription.deleted': {
      const sub = event.data.object as Stripe.Subscription
      const userId = sub.metadata?.user_id || await userIdForCustomer(sub.customer as string)
      await setPlan(userId, 'free', 'canceled')
      break
    }
    case 'invoice.payment_failed': {
      const inv = event.data.object as Stripe.Invoice
      const userId = inv.metadata?.user_id || await userIdForCustomer(inv.customer as string)
      if (userId) {
        // Keep the plan but record the state; Stripe retries per its dunning
        // settings and a later subscription.updated event settles the outcome.
        await admin.from('profiles').update({ subscription_status: 'past_due' }).eq('id', userId)
      }
      break
    }
    default:
      break
  }

  return new Response('ok', { status: 200 })
})
