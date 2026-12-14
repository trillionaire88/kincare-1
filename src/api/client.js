import { createClient } from '@supabase/supabase-js'

// ---------------------------------------------------------------------------
// Supabase client + a thin adapter that preserves the entity/auth API the app
// was written against, so call sites read `api.entities.Child.list()` and
// `api.auth.me()` exactly as before. Data access is authorised by Postgres RLS
// (see supabase/migrations) — the client only ever uses the public anon key.
// ---------------------------------------------------------------------------

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL || ''
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY || ''

export const isBackendConfigured = () => Boolean(SUPABASE_URL && SUPABASE_ANON_KEY)

// Guard: if the backend isn't configured yet, the app still boots (degraded) —
// every data/auth call throws a clear, catchable error instead of crashing at
// import time. This mirrors the previous "boots without a backend URL" behaviour.
export const supabase = isBackendConfigured()
  ? createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      // PKCE rather than auth-js's implicit default: the Google/Apple callback
      // comes back as a `?code=` tied to a verifier in this browser, not as a
      // `#access_token=` that would be a working session for anyone holding the
      // URL. Matters here — a session reads a child's medical and court records.
      auth: { flowType: 'pkce', persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
    })
  : null

function requireBackend() {
  if (!supabase) {
    throw new Error(
      'Supabase backend not configured. Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY (see .env.example).',
    )
  }
  return supabase
}

// Map an order string ("-created_date" => desc, "sort_order" => asc).
export function parseOrder(order) {
  if (!order) return null
  const desc = order.startsWith('-')
  return { col: desc ? order.slice(1) : order, ascending: !desc }
}

// Entity name -> Postgres table. Keys match how the app references entities.
const TABLES = {
  Child: 'children',
  Medication: 'medications',
  MedicationAdministration: 'medication_administrations',
  HealthAppointment: 'health_appointments',
  CourtDate: 'court_dates',
  ContactVisit: 'contact_visits',
  CaseworkerNote: 'caseworker_notes',
  CareTeamContact: 'care_team_contacts',
  DailyCareLog: 'daily_care_logs',
  Incident: 'incidents',
  LifeStoryChapter: 'life_story_chapters',
  MemoryBoxItem: 'memory_box_items',
  ThingsAboutMe: 'things_about_me',
  HouseholdMember: 'household_members',
  SupportRequest: 'support_requests',
  CarerWellbeing: 'carer_wellbeing',
  AppFeedback: 'app_feedback',
  AccountDeletionRequest: 'account_deletion_requests',
}

// Normalise a write payload: turn empty-string values into null. HTML date /
// number inputs yield "" when left blank, and Postgres rejects "" for date /
// numeric / boolean columns (error 22007 "invalid input syntax for type date").
// Every writable column in the app schema is nullable (the only NOT NULL text
// column, stripe_events.id, is set server-side to a real id, never ""), so this
// is safe across all tables and fixes optional dates/numbers in every form.
export function normalizeWrite(values) {
  if (!values || typeof values !== 'object' || Array.isArray(values)) return values
  const out = {}
  for (const [k, v] of Object.entries(values)) out[k] = v === '' ? null : v
  return out
}

function makeEntity(table) {
  return {
    async list(order, limit) {
      let query = requireBackend().from(table).select('*')
      const o = parseOrder(order)
      if (o) query = query.order(o.col, { ascending: o.ascending })
      if (limit) query = query.limit(limit)
      const { data, error } = await query
      if (error) throw error
      return data || []
    },
    async filter(criteria = {}, order, limit) {
      let query = requireBackend().from(table).select('*').match(criteria)
      const o = parseOrder(order)
      if (o) query = query.order(o.col, { ascending: o.ascending })
      if (limit) query = query.limit(limit)
      const { data, error } = await query
      if (error) throw error
      return data || []
    },
    async get(id) {
      const { data, error } = await requireBackend().from(table).select('*').eq('id', id).single()
      if (error) throw error
      return data
    },
    async create(values) {
      const { data, error } = await requireBackend().from(table).insert(normalizeWrite(values)).select().single()
      if (error) throw error
      return data
    },
    async update(id, values) {
      const { data, error } = await requireBackend()
        .from(table)
        .update(normalizeWrite(values))
        .eq('id', id)
        .select()
        .single()
      if (error) throw error
      return data
    },
    async delete(id) {
      const { error } = await requireBackend().from(table).delete().eq('id', id)
      if (error) throw error
      return { id }
    },
  }
}

const entities = Object.fromEntries(
  Object.entries(TABLES).map(([name, table]) => [name, makeEntity(table)]),
)

// A coarse, human-readable label for the current browser, for the security log.
// Deliberately coarse: enough for a carer to recognise "that wasn't me", not a
// fingerprint. Never sent anywhere but the carer's own row.
export function describeDevice(ua = typeof navigator === 'undefined' ? '' : navigator.userAgent) {
  const os =
    /iPhone|iPad|iPod/i.test(ua) ? 'iOS' :
    /Android/i.test(ua) ? 'Android' :
    /Mac OS X/i.test(ua) ? 'Mac' :
    /Windows/i.test(ua) ? 'Windows' :
    /Linux/i.test(ua) ? 'Linux' : 'Unknown device'
  const browser =
    /Edg\//i.test(ua) ? 'Edge' :
    /OPR\//i.test(ua) ? 'Opera' :
    /Firefox\//i.test(ua) ? 'Firefox' :
    /Chrome\//i.test(ua) ? 'Chrome' :
    /Safari\//i.test(ua) ? 'Safari' : 'browser'
  return `${browser} on ${os}`
}

// ---- Auth adapter (Supabase Auth + a `profiles` row for app-specific fields) ----
const auth = {
  /** Current signed-in user merged with their profile row. Throws if not signed in. */
  async me() {
    const sb = requireBackend()
    const { data: { user } } = await sb.auth.getUser()
    if (!user) {
      const err = new Error('Not authenticated')
      err.status = 401
      throw err
    }
    const { data: profile } = await sb.from('profiles').select('*').eq('id', user.id).single()
    return { id: user.id, email: user.email, ...(profile || {}) }
  },

  /** Update the current user's profile fields (role, plan, onboarding, terms…). */
  async updateMe(values) {
    const sb = requireBackend()
    const { data: { user } } = await sb.auth.getUser()
    if (!user) throw new Error('Not authenticated')
    const { data, error } = await sb
      .from('profiles')
      .update(normalizeWrite(values))
      .eq('id', user.id)
      .select()
      .single()
    if (error) throw error
    return data
  },

  async signInWithPassword(email, password) {
    const { data, error } = await requireBackend().auth.signInWithPassword({ email, password })
    if (error) throw error
    return data
  },

  async signUp(email, password) {
    const { data, error } = await requireBackend().auth.signUp({ email, password })
    if (error) throw error
    return data
  },

  /** OAuth (Google / Apple). Provider apps must be configured in Supabase Auth. */
  async signInWithOAuth(provider, redirectTo = window.location.origin) {
    const { data, error } = await requireBackend().auth.signInWithOAuth({
      provider,
      options: { redirectTo },
    })
    if (error) throw error
    return data
  },

  /**
   * Sign out. `scope` is passed straight to GoTrue and is the real thing:
   *   'global' (default, unchanged behaviour) revokes every refresh token for
   *   this user server-side; 'local' ends only this browser's session.
   */
  async logout(redirectUrl, scope = 'global') {
    if (supabase) await supabase.auth.signOut({ scope })
    if (redirectUrl) window.location.assign(redirectUrl)
  },

  /**
   * Revoke every OTHER session and keep this one. This is a genuine server-side
   * token revocation, not a flag — it is the honest answer to "someone else is
   * signed in as me", because Supabase gives the client no way to list or kill
   * one specific session. See src/components/auth/SecuritySettings.jsx.
   */
  async signOutOtherDevices() {
    const { error } = await requireBackend().auth.signOut({ scope: 'others' })
    if (error) throw error
    await auth.security.record('signed_out_other_devices')
    return { ok: true }
  },

  // ---- Second factor (TOTP) -------------------------------------------------
  // Thin passthrough to supabase.auth.mfa.*, kept here so screens keep talking
  // to `api.auth.*` like everything else. The AUTHORITATIVE check is not any of
  // this: it is public.mfa_satisfied() in RLS (migration 0006). These calls only
  // decide what the app shows.
  mfa: {
    /** Verified + pending TOTP factors for the signed-in carer. */
    async listFactors() {
      const { data, error } = await requireBackend().auth.mfa.listFactors()
      if (error) throw error
      return data?.totp || []
    },

    /** { currentLevel, nextLevel }. nextLevel === 'aal2' means a factor is armed. */
    async assuranceLevel() {
      const { data, error } = await requireBackend().auth.mfa.getAuthenticatorAssuranceLevel()
      if (error) throw error
      return { currentLevel: data?.currentLevel || 'aal1', nextLevel: data?.nextLevel || 'aal1' }
    },

    /** Start enrolment: returns { factorId, qrCode, secret }. */
    async enroll() {
      const sb = requireBackend()
      // Clear out any abandoned half-finished factor first, otherwise GoTrue
      // rejects the new one on the friendly-name/limit check and the carer hits
      // a dead end they cannot clear from the UI.
      const { data: existing } = await sb.auth.mfa.listFactors()
      for (const f of existing?.totp || []) {
        if (f.status !== 'verified') await sb.auth.mfa.unenroll({ factorId: f.id }).catch(() => {})
      }
      const { data, error } = await sb.auth.mfa.enroll({ factorType: 'totp' })
      if (error) throw error
      return { factorId: data.id, qrCode: data.totp?.qr_code, secret: data.totp?.secret }
    },

    /** Challenge + verify in one step; on success the session becomes aal2. */
    async verify(factorId, code) {
      const { data, error } = await requireBackend().auth.mfa.challengeAndVerify({
        factorId,
        code: String(code).trim(),
      })
      if (error) throw error
      return data
    },

    /** Remove a factor. GoTrue requires an aal2 session to remove a verified one. */
    async unenroll(factorId) {
      const { error } = await requireBackend().auth.mfa.unenroll({ factorId })
      if (error) throw error
      return { ok: true }
    },
  },

  // ---- Recovery codes (hashed server-side; see the mfa-recovery-codes fn) ----
  recovery: {
    /** { remaining, hasVerifiedFactor } */
    status() {
      return functions.invoke('mfa-recovery-codes', { action: 'status' })
    },
    /** Requires an aal2 session. Returns { codes } — shown once, never again. */
    generate() {
      return functions.invoke('mfa-recovery-codes', { action: 'generate' })
    },
    /** Burns a code and removes the lost authenticator. Allowed at aal1. */
    redeem(code) {
      return functions.invoke('mfa-recovery-codes', { action: 'redeem', code })
    },
  },

  /**
   * Permanently delete the signed-in carer's account and every record they own
   * (see the delete-account edge function). Needs an aal2 session when the
   * carer has an authenticator turned on.
   */
  deleteAccount() {
    return functions.invoke('delete-account', { confirm: 'DELETE' })
  },

  // ---- Account security log -------------------------------------------------
  security: {
    /**
     * Append an event. Advisory only, and deliberately non-throwing: a failure
     * to log must never block signing in or out.
     */
    async record(event, deviceLabel) {
      if (!supabase) return null
      try {
        const { data: { user } } = await supabase.auth.getUser()
        if (!user) return null
        await supabase.from('auth_security_events').insert({
          user_id: user.id,
          event,
          device_label: deviceLabel || describeDevice(),
          user_agent: typeof navigator === 'undefined' ? null : navigator.userAgent?.slice(0, 400),
        })
      } catch {
        // Non-fatal by design.
      }
      return null
    },

    /** Newest-first security events for the signed-in carer. */
    async recentEvents(limit = 20) {
      const { data, error } = await requireBackend()
        .from('auth_security_events')
        .select('*')
        .order('occurred_at', { ascending: false })
        .limit(limit)
      if (error) throw error
      return data || []
    },
  },

  redirectToLogin(returnUrl = window.location.href) {
    window.location.assign(`/login?next=${encodeURIComponent(returnUrl)}`)
  },

  /** Subscribe to auth state changes; returns an unsubscribe function. */
  onAuthStateChange(callback) {
    if (!supabase) return () => {}
    const { data } = supabase.auth.onAuthStateChange((_event, session) => callback(session))
    return () => data.subscription.unsubscribe()
  },
}

// Backend functions (Supabase Edge Functions), e.g. Stripe checkout session.
const functions = {
  async invoke(name, body) {
    const { data, error } = await requireBackend().functions.invoke(name, { body })
    if (error) throw error
    return data
  },
}

// Record a sign-in once per browser tab session. auth-js re-emits SIGNED_IN on
// session restore and on some token refreshes, so the sessionStorage marker is
// what stops the security log filling with duplicates of the same sign-in.
if (supabase) {
  supabase.auth.onAuthStateChange((event, session) => {
    if (event !== 'SIGNED_IN' || !session?.user) return
    const key = `kincare.signin-logged.${session.user.id}`
    try {
      if (window.sessionStorage.getItem(key)) return
      window.sessionStorage.setItem(key, '1')
    } catch {
      // Private mode / storage disabled: log it anyway — a duplicate row is
      // cheaper than losing the record entirely.
    }
    void auth.security.record('sign_in')
  })
}

export const api = { entities, auth, functions }
export default api
