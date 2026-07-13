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
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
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

  async logout(redirectUrl) {
    if (supabase) await supabase.auth.signOut()
    if (redirectUrl) window.location.assign(redirectUrl)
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

export const api = { entities, auth, functions }
export default api
