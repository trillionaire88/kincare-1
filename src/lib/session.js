// KinCare — idle-session policy. Pure functions, no I/O: unit-tested here and
// driven by the idle watcher in src/lib/AuthContext.jsx.
//
// Supabase keeps a session alive indefinitely via silent refresh, so a tab left
// open on a kitchen laptop stays signed in forever. Kinship and foster carers
// share devices with partners, respite carers and — routinely — the children
// themselves, so an idle cap is not paranoia here, it is the normal case.
//
// The window is scoped by what is on screen. Every authenticated KinCare route
// renders a child's record (medications, court dates, caseworker notes), so those
// get the tight window; only the account/legal/help shelf, which shows no child
// data, gets the relaxed one. Unknown paths fail closed to the tight window.
//
// This is defence in depth on the CLIENT. The authoritative revoke is the
// supabase.auth.signOut() the watcher fires; nothing here can be trusted against
// an attacker driving the REST API, which is what migration 0006 is for.

const MIN = 60_000

export const IDLE_LIMITS = Object.freeze({
  privileged: 15 * MIN, // anything rendering a child's record
  standard: 30 * MIN, // settings, legal, help — no child data on screen
  default: 15 * MIN, // unknown route -> fail closed
})

// Route prefixes that show no child data. Everything else in the signed-in app
// is treated as privileged, including "/" (Home surfaces medication alerts).
const STANDARD_PREFIXES = ['/settings', '/legal', '/pricing', '/welcome', '/login']

export function idleTierForPath(pathname) {
  if (typeof pathname !== 'string' || !pathname.startsWith('/')) return 'privileged'
  return STANDARD_PREFIXES.some((p) => pathname === p || pathname.startsWith(`${p}/`))
    ? 'standard'
    : 'privileged'
}

export function idleLimitMs(tier) {
  return IDLE_LIMITS[tier] ?? IDLE_LIMITS.default
}

// Has the session been idle past the tier's limit? A missing lastActiveAt (no
// activity recorded yet) counts as fresh, never expired.
export function isExpired(lastActiveAt, now = Date.now(), tier) {
  if (lastActiveAt == null) return false
  return now - lastActiveAt > idleLimitMs(tier)
}

// ── Shared last-activity anchor ──────────────────────────────────────────────
//
// The anchor MUST be shared between tabs. Held in a per-tab React ref, a carer
// who leaves the court-record tab open behind the one they are typing in gets
// signed out of the tab they are actually using the moment the background one
// crosses 15 minutes — because sign-out revokes the session, not the tab. The
// cheapest thing every tab in the browser can see is localStorage.

export const LAST_ACTIVE_KEY = 'kincare.session.lastActiveAt'

// Floor between writes. `scroll` fires hundreds of times in one gesture and this
// touches storage; a resolution well under the 30s tick is plenty.
export const ACTIVITY_WRITE_INTERVAL_MS = 15_000

// Fallback clock for the browsers that make localStorage throw — Safari private
// mode, managed/locked-down profiles, storage full. Without it a storage failure
// is a silent fail-OPEN: every read comes back null, isExpired() answers "fresh"
// forever, and the idle cap quietly stops existing on exactly the shared devices
// it was written for. In memory the window no longer spans tabs; it still ends.
let memoryLastActive = null

export function readLastActive() {
  try {
    const raw = window.localStorage.getItem(LAST_ACTIVE_KEY)
    if (raw != null) {
      const value = Number(raw)
      if (Number.isFinite(value)) return value
    }
  } catch {
    /* fall through to the in-memory clock */
  }
  return memoryLastActive
}

export function writeLastActive(at = Date.now()) {
  memoryLastActive = at
  try {
    window.localStorage.setItem(LAST_ACTIVE_KEY, String(at))
  } catch {
    /* blocked storage — the in-memory clock still bounds this tab */
  }
  return at
}

export function clearLastActive() {
  memoryLastActive = null
  try {
    window.localStorage.removeItem(LAST_ACTIVE_KEY)
  } catch {
    /* nothing to clean up */
  }
}

/**
 * Which activity timestamp to judge against: the newest of what any tab has
 * published and what this tab has seen itself.
 *
 * Math.max is right in both directions. Another tab being busy keeps this one
 * alive, and this tab's own input still counts inside the window where its write
 * is throttled — reading storage alone would expire a tab up to
 * ACTIVITY_WRITE_INTERVAL_MS early.
 *
 * The fallback direction is deliberately the opposite of a session-start anchor,
 * which must fail CLOSED: an unknown *activity* time falls back to what this tab
 * knows rather than signing a working carer out because storage is blocked.
 */
export function resolveLastActivity({ stored, fallback } = {}) {
  const s = Number.isFinite(stored) ? stored : null
  const f = Number.isFinite(fallback) ? fallback : null
  if (s === null) return f
  if (f === null) return s
  return Math.max(s, f)
}
