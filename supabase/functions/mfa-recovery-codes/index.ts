// Supabase Edge Function: issue and redeem MFA recovery codes.
//
// Plaintext codes exist for exactly one response and are never stored — the table
// holds PBKDF2-SHA256 hashes, is FORCE RLS with zero policies, and is reachable
// only with the service-role key (see migration 0007). The client cannot read,
// write or enumerate it.
//
// Why redeeming REMOVES the factor rather than minting an aal2 session: GoTrue
// will not issue an aal2 token off anything but a real factor challenge, and
// KinCare rows are owner-scoped with no household model — a carer who has lost
// their authenticator has no other way back to a child's medication schedule.
// Burning a code therefore deletes the lost TOTP factor, which drops the carer
// back into the graceful never-enrolled state that public.mfa_satisfied() allows,
// and the UI immediately asks them to enrol again on a device they still hold.
//
// Actions (POST body { action }):
//   status   - aal1 ok  - { remaining, hasVerifiedFactor }
//   generate - aal2 ONLY - replaces the set, returns 10 plaintext codes ONCE
//   redeem   - aal1 ok  - { code } -> verifies, burns it, deletes TOTP factors
//
// `generate` demands aal2 on purpose: if a password-only caller could mint codes
// they could mint one and redeem it, and the second factor would be worthless.
//
// Secrets: SUPABASE_URL, SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY (injected).
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import { corsHeadersFor, parseAllowedOrigins } from '../_shared/origins.ts'

// Optional secret ALLOWED_ORIGINS: comma-separated app origins (see _shared/origins.ts).
const ALLOWED_ORIGINS = parseAllowedOrigins(Deno.env.get('ALLOWED_ORIGINS'))

// CORS headers are added per request in Deno.serve below.
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } })

// ---------------------------------------------------------------------------
// Codes: 10 characters from a 32-symbol alphabet with no 0/O/1/I lookalikes —
// 50 bits of entropy, readable off a printed card at 2am.
// ---------------------------------------------------------------------------
const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
const CODE_COUNT = 10
const PBKDF2_ITERATIONS = 120_000

function newCode(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(10))
  const chars = Array.from(bytes, (b) => ALPHABET[b % ALPHABET.length])
  return `${chars.slice(0, 5).join('')}-${chars.slice(5).join('')}`
}

// Accept whatever the carer types: spaces, dashes, lower case.
function normalise(code: string): string {
  return String(code || '').toUpperCase().replace(/[^A-Z0-9]/g, '')
}

const b64 = (u8: Uint8Array) => btoa(String.fromCharCode(...u8))
const unb64 = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0))

async function derive(code: string, salt: Uint8Array, iterations: number): Promise<Uint8Array> {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(code), 'PBKDF2', false, ['deriveBits'])
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', salt, iterations, hash: 'SHA-256' },
    key,
    256,
  )
  return new Uint8Array(bits)
}

async function hashCode(code: string): Promise<string> {
  const salt = crypto.getRandomValues(new Uint8Array(16))
  const hash = await derive(normalise(code), salt, PBKDF2_ITERATIONS)
  return `pbkdf2$sha256$${PBKDF2_ITERATIONS}$${b64(salt)}$${b64(hash)}`
}

// Constant-time compare so a timing signal cannot leak a prefix.
function equalBytes(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false
  let diff = 0
  for (let i = 0; i < a.length; i++) diff |= a[i] ^ b[i]
  return diff === 0
}

async function matches(code: string, stored: string): Promise<boolean> {
  const [scheme, algo, iterations, salt, hash] = String(stored).split('$')
  if (scheme !== 'pbkdf2' || algo !== 'sha256') return false
  const candidate = await derive(normalise(code), unb64(salt), Number(iterations))
  return equalBytes(candidate, unb64(hash))
}

// ---------------------------------------------------------------------------
// The `aal` claim is not on the user object, so read it off the token payload —
// but only AFTER getUser() has round-tripped the token to the auth server, which
// is what proves the token is genuine, unexpired and unrevoked.
// ---------------------------------------------------------------------------
function claimsOf(jwt: string): Record<string, unknown> {
  try {
    const payload = jwt.split('.')[1]
    return JSON.parse(atob(payload.replace(/-/g, '+').replace(/_/g, '/')))
  } catch {
    return {}
  }
}

// Fixed-window bucket. 10 redeem attempts per carer per 15 minutes.
async function rateLimited(admin: ReturnType<typeof createClient>, bucket: string, subject: string, max: number, windowMinutes: number) {
  const cutoff = Date.now() - windowMinutes * 60_000
  const { data: row } = await admin
    .from('auth_rate_limits')
    .select('id, count, window_started_at')
    .eq('bucket', bucket)
    .eq('subject', subject)
    .maybeSingle()

  // Compare instants, not ISO strings: Postgres renders "+00:00" where JS renders
  // "Z", so a lexicographic compare would quietly widen the window.
  if (!row || new Date(row.window_started_at).getTime() < cutoff) {
    await admin.from('auth_rate_limits')
      .upsert({ bucket, subject, count: 1, window_started_at: new Date().toISOString() }, { onConflict: 'bucket,subject' })
    return false
  }
  if (row.count >= max) return true
  await admin.from('auth_rate_limits').update({ count: row.count + 1 }).eq('id', row.id)
  return false
}

// GoTrue admin REST rather than the SDK helper: the endpoint is stable across
// supabase-js versions, and this is the one call that must not silently no-op.
async function deleteFactor(userId: string, factorId: string) {
  const url = `${Deno.env.get('SUPABASE_URL')}/auth/v1/admin/users/${userId}/factors/${factorId}`
  const key = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
  const res = await fetch(url, {
    method: 'DELETE',
    headers: { apikey: key, Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
  })
  if (!res.ok && res.status !== 404) {
    throw new Error(`Could not remove the authenticator (${res.status}). Please contact support.`)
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
  try {
    const authHeader = req.headers.get('Authorization') ?? ''
    const jwt = authHeader.replace(/^Bearer\s+/i, '')

    const caller = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_ANON_KEY')!,
      { global: { headers: { Authorization: authHeader } } },
    )
    const { data: { user } } = await caller.auth.getUser()
    if (!user) return json({ error: 'Not authenticated' }, 401)

    const admin = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
      { auth: { persistSession: false } },
    )

    const aal = String(claimsOf(jwt).aal ?? 'aal1')
    const { action, code } = await req.json().catch(() => ({ action: 'status' }))

    // Which factors are actually armed for this carer? Read through the admin
    // client so an aal1 caller cannot lie about it.
    const factorsRes = await fetch(
      `${Deno.env.get('SUPABASE_URL')}/auth/v1/admin/users/${user.id}/factors`,
      {
        headers: {
          apikey: Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
          Authorization: `Bearer ${Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!}`,
        },
      },
    )
    // GoTrue has shipped both a bare array and { factors: [...] } here; accept either.
    const factorsBody = factorsRes.ok ? await factorsRes.json() : []
    const factors: Array<{ id: string; status: string }> =
      Array.isArray(factorsBody) ? factorsBody : (factorsBody?.factors ?? [])
    const verified = factors.filter((f) => f.status === 'verified')

    const remaining = async () => {
      const { count } = await admin
        .from('mfa_recovery_codes')
        .select('id', { count: 'exact', head: true })
        .eq('user_id', user.id)
        .is('used_at', null)
      return count ?? 0
    }

    if (action === 'status') {
      return json({ remaining: await remaining(), hasVerifiedFactor: verified.length > 0 })
    }

    if (action === 'generate') {
      if (aal !== 'aal2') {
        return json({ error: 'Verify your authenticator code before creating recovery codes.' }, 403)
      }
      const codes = Array.from({ length: CODE_COUNT }, newCode)
      const rows = await Promise.all(
        codes.map(async (c) => ({ user_id: user.id, code_hash: await hashCode(c) })),
      )
      // Replace the set — old codes stop working the moment new ones are shown.
      await admin.from('mfa_recovery_codes').delete().eq('user_id', user.id)
      const { error } = await admin.from('mfa_recovery_codes').insert(rows)
      if (error) throw error
      await admin.from('auth_security_events')
        .insert({ user_id: user.id, event: 'recovery_codes_generated' })
      return json({ codes, remaining: codes.length })
    }

    if (action === 'redeem') {
      if (await rateLimited(admin, 'mfa_recovery_redeem', user.id, 10, 15)) {
        return json({ error: 'Too many attempts. Wait 15 minutes and try again.' }, 429)
      }
      const supplied = normalise(code)
      if (supplied.length < 8) return json({ error: 'That does not look like a recovery code.' }, 400)

      const { data: rows } = await admin
        .from('mfa_recovery_codes')
        .select('id, code_hash')
        .eq('user_id', user.id)
        .is('used_at', null)

      let hit: string | null = null
      for (const row of rows ?? []) {
        if (await matches(supplied, row.code_hash)) { hit = row.id; break }
      }
      if (!hit) return json({ error: 'That recovery code is not valid or has already been used.' }, 401)

      // Burn first: a crash after this point must not leave the code reusable.
      await admin.from('mfa_recovery_codes').update({ used_at: new Date().toISOString() }).eq('id', hit)

      // ...but a burn that buys nothing has to be given back. deleteFactor()
      // throws on any non-2xx from GoTrue, and that throw used to fall through to
      // the outer catch with the code already spent — so a carer who is locked
      // out of their authenticator would lose one of their ten codes per attempt
      // and still not be able to reach the child's medication schedule. Ten
      // tries and the account is unrecoverable. Roll the burn back and let them
      // try again.
      try {
        for (const f of verified) await deleteFactor(user.id, f.id)
      } catch (err) {
        await admin.from('mfa_recovery_codes')
          .update({ used_at: null })
          .eq('id', hit)
          .eq('user_id', user.id)
        await admin.from('auth_security_events')
          .insert({ user_id: user.id, event: 'recovery_code_redeem_failed' })
        return json({
          error: `${(err as Error)?.message ?? 'Could not remove the authenticator.'} Your recovery code has not been used up — please try again.`,
        }, 502)
      }

      await admin.from('auth_security_events')
        .insert({ user_id: user.id, event: 'recovery_code_used' })

      return json({ ok: true, factorsRemoved: verified.length, remaining: await remaining() })
    }

    return json({ error: `Unknown action "${action}"` }, 400)
  } catch (err) {
    return json({ error: String((err as Error)?.message ?? err) }, 400)
  }
}
