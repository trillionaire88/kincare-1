// Supabase Edge Function: permanently delete the signed-in carer's account.
//
// Every carer-owned table references auth.users(id) ON DELETE CASCADE
// (migrations 0001 and 0007), so deleting the auth user removes the profile,
// every child record, log, medication, court date, note and security event in
// one step. Nothing is left behind in public tables.
//
// Order matters:
//   1. Prove who is calling (getUser round-trips the JWT to the auth server).
//   2. Require the typed confirmation, and aal2 if the carer has an authenticator.
//   3. Cancel any Stripe subscription that could still bill them. If that fails
//      we stop and delete nothing, so a carer is never charged for an account
//      that no longer exists.
//   4. Delete the auth user (cascades to all data).
//
// Secrets: SUPABASE_URL, SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY (injected);
// STRIPE_SECRET_KEY (optional: without it, carers with a Stripe customer id are
// refused and asked to contact support rather than left billing).
import Stripe from 'https://esm.sh/stripe@16?target=deno'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import { corsHeadersFor, parseAllowedOrigins } from '../_shared/origins.ts'
import { deletionBlockReason, subscriptionsToCancel } from '../_shared/accountDeletion.ts'

const ALLOWED_ORIGINS = parseAllowedOrigins(Deno.env.get('ALLOWED_ORIGINS'))

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } })

// The `aal` claim is read off the token only AFTER getUser() has verified it.
function claimsOf(jwt: string): Record<string, unknown> {
  try {
    const payload = jwt.split('.')[1]
    return JSON.parse(atob(payload.replace(/-/g, '+').replace(/_/g, '/')))
  } catch {
    return {}
  }
}

Deno.serve(async (req) => {
  const res = await handle(req)
  for (const [k, v] of Object.entries(corsHeadersFor(req.headers.get('Origin'), ALLOWED_ORIGINS))) {
    res.headers.set(k, v)
  }
  return res
})

async function handle(req: Request): Promise<Response> {
  if (req.method === 'OPTIONS') return new Response('ok')
  if (req.method !== 'POST') return json({ error: 'Method not allowed' }, 405)
  try {
    const url = Deno.env.get('SUPABASE_URL')!
    const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    const authHeader = req.headers.get('Authorization') ?? ''
    const jwt = authHeader.replace(/^Bearer\s+/i, '')

    const caller = createClient(url, Deno.env.get('SUPABASE_ANON_KEY')!, {
      global: { headers: { Authorization: authHeader } },
    })
    const { data: { user } } = await caller.auth.getUser()
    if (!user) return json({ error: 'Not authenticated' }, 401)

    const { confirm } = await req.json().catch(() => ({ confirm: null }))

    // Which factors are armed? Read through the admin API so the caller cannot lie.
    const adminHeaders = { apikey: serviceKey, Authorization: `Bearer ${serviceKey}` }
    const factorsRes = await fetch(`${url}/auth/v1/admin/users/${user.id}/factors`, { headers: adminHeaders })
    if (!factorsRes.ok) return json({ error: 'Could not check your sign-in security. Please try again.' }, 502)
    const factorsBody = await factorsRes.json()
    const factors: Array<{ status: string }> =
      Array.isArray(factorsBody) ? factorsBody : (factorsBody?.factors ?? [])
    const hasVerifiedFactor = factors.some((f) => f.status === 'verified')

    const blocked = deletionBlockReason({
      confirm,
      aal: String(claimsOf(jwt).aal ?? 'aal1'),
      hasVerifiedFactor,
    })
    if (blocked) return json({ error: blocked.error }, blocked.status)

    const admin = createClient(url, serviceKey, { auth: { persistSession: false } })
    const { data: profile } = await admin
      .from('profiles')
      .select('stripe_customer_id')
      .eq('id', user.id)
      .maybeSingle()

    // Stop billing first. Any failure here aborts the deletion.
    const customerId = profile?.stripe_customer_id
    if (customerId) {
      const secret = Deno.env.get('STRIPE_SECRET_KEY')
      if (!secret) {
        return json({ error: 'Your subscription could not be cancelled automatically. Please contact support.' }, 503)
      }
      const stripe = new Stripe(secret, { apiVersion: '2024-06-20' })
      const subs = await stripe.subscriptions.list({ customer: customerId, status: 'all', limit: 100 })
      for (const id of subscriptionsToCancel(subs.data)) {
        await stripe.subscriptions.cancel(id)
      }
    }

    // GoTrue admin REST: the one call that must not silently no-op.
    const del = await fetch(`${url}/auth/v1/admin/users/${user.id}`, {
      method: 'DELETE',
      headers: { ...adminHeaders, 'Content-Type': 'application/json' },
    })
    if (!del.ok && del.status !== 404) {
      return json({ error: 'Your account could not be deleted right now. Please try again or contact support.' }, 502)
    }

    return json({ ok: true })
  } catch (err) {
    // Log the detail server-side; keep the browser message generic.
    console.error('delete-account failed', err)
    return json({ error: 'Your account could not be deleted right now. Please try again or contact support.' }, 500)
  }
}
