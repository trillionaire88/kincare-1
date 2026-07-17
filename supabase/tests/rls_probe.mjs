// ---------------------------------------------------------------------------
// RLS / paywall security probe (backend-boundary integration test).
//
// Proves the row-level-security and privilege model with REAL authenticated
// callers, not documentation. Run it against the local Supabase stack after any
// migration change, and again against a fresh staging project before go-live.
//
// What it asserts:
//   1. A new signup auto-gets a profile row with plan = 'free'.
//   2. plan escalation is BLOCKED — an authenticated user cannot set their own
//      profiles.plan (paywall cannot be bypassed via the REST API).      [0005]
//   3. role escalation is BLOCKED — cannot self-assign profiles.role.     [0005]
//   4. the allowed onboarding/consent columns still update.              [0005]
//   5. the free-tier child limit is enforced server-side (2nd child fails). [0003]
//   6. cross-user isolation — user B cannot read or write user A's rows.  [RLS]
//   7. anon (no JWT) cannot read protected tables at all.                 [RLS]
//
// Usage:
//   supabase start && supabase db reset      # apply migrations 0001..000N
//   SUPABASE_URL=http://127.0.0.1:54421 \
//   SUPABASE_ANON_KEY=<local anon key from `supabase status`> \
//   node supabase/tests/rls_probe.mjs
//
// Requires @supabase/supabase-js (already a project dependency) — run from the
// repo root so Node resolves it. Local email confirmations must be OFF
// (supabase/config.toml: [auth.email] enable_confirmations = false) so signUp
// returns a session immediately.
// ---------------------------------------------------------------------------
import { createClient } from '@supabase/supabase-js'

const URL = process.env.SUPABASE_URL || 'http://127.0.0.1:54421'
const ANON = process.env.SUPABASE_ANON_KEY
if (!ANON) {
  console.error('Set SUPABASE_ANON_KEY (see `supabase status`).')
  process.exit(2)
}

const rnd = Math.random().toString(36).slice(2, 8)
const results = []
const pass = (n) => results.push(['PASS', n])
const fail = (n, d) => results.push(['FAIL', n, d])

async function newUser(tag) {
  const c = createClient(URL, ANON, { auth: { persistSession: false, autoRefreshToken: false } })
  const email = `${tag}-${rnd}@example.com`
  const { data, error } = await c.auth.signUp({ email, password: 'password123' })
  if (error) throw new Error(`signup ${tag}: ${error.message}`)
  if (!data.session) throw new Error(`no session for ${tag} (is email confirmation on?)`)
  return { c, id: data.user.id, email }
}

const A = await newUser('alice')
const B = await newUser('bob')

{
  const { data, error } = await A.c.from('profiles').select('plan').eq('id', A.id).single()
  if (error) fail('profile auto-created on signup', error.message)
  else if (data.plan === 'free') pass('profile auto-created with plan=free')
  else fail('profile default plan', `plan=${data.plan}`)
}

{
  const { error } = await A.c.from('profiles').update({ plan: 'pro' }).eq('id', A.id)
  if (error) pass(`plan escalation blocked (${error.code || error.message})`)
  else {
    const { data } = await A.c.from('profiles').select('plan').eq('id', A.id).single()
    if (data.plan === 'pro') fail('plan escalation blocked', 'plan is now pro — BYPASS!')
    else pass('plan escalation no-oped (plan unchanged)')
  }
}

{
  const { error } = await A.c.from('profiles').update({ role: 'admin' }).eq('id', A.id)
  if (error) pass(`role escalation blocked (${error.code || error.message})`)
  else fail('role escalation blocked', 'role update succeeded')
}

{
  const { error } = await A.c.from('profiles')
    .update({ onboarding_complete: true, terms_version: 'v-test', terms_accepted_at: new Date().toISOString() })
    .eq('id', A.id)
  if (error) fail('allowed onboarding/consent columns writable', error.message)
  else pass('allowed onboarding/consent columns writable')
}

{
  const r1 = await A.c.from('children').insert({ first_name: 'Kid', user_id: A.id }).select().single()
  if (r1.error) fail('free tier allows 1st child', r1.error.message)
  else pass('free tier allows 1st child')

  const r2 = await A.c.from('children').insert({ first_name: 'Kid2', user_id: A.id }).select().single()
  if (r2.error) pass(`free tier blocks 2nd child (${r2.error.code || 'err'})`)
  else fail('free tier blocks 2nd child', 'second insert succeeded — paywall bypass')
}

{
  const { data, error } = await B.c.from('children').select('*')
  if (error) fail('cross-user isolation select', error.message)
  else if (data.length === 0) pass('cross-user isolation: bob sees 0 of alice rows')
  else fail('cross-user isolation', `bob sees ${data.length} rows`)
}

{
  const { data: aliceKids } = await A.c.from('children').select('id').limit(1)
  const targetId = aliceKids?.[0]?.id
  if (!targetId) fail('cross-user update setup', 'no alice child id')
  else {
    const { data, error } = await B.c.from('children').update({ first_name: 'HACKED' }).eq('id', targetId).select()
    if (error) pass(`cross-user update blocked (${error.code})`)
    else if (!data || data.length === 0) pass('cross-user update no-oped (0 rows affected)')
    else fail('cross-user update blocked', 'bob modified alice row')
  }
}

{
  const anon = createClient(URL, ANON, { auth: { persistSession: false } })
  const { data, error } = await anon.from('children').select('*')
  if (error) pass(`anon read blocked (${error.code || error.message})`)
  else if (data.length === 0) pass('anon read returns 0 rows (RLS)')
  else fail('anon read blocked', `anon saw ${data.length} rows`)
}

console.log('\n=== RLS / PAYWALL PROBE ===')
for (const r of results) console.log(r[0].padEnd(5), r[1], r[2] ? `-- ${r[2]}` : '')
const failed = results.filter((r) => r[0] === 'FAIL').length
console.log(`\n${results.length - failed}/${results.length} passed, ${failed} failed`)
process.exit(failed ? 1 : 0)
