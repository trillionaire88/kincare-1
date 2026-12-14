// Shared origin rules for the browser-facing edge functions.
//
// Pure helpers (no Deno APIs) so they can be unit-tested with Vitest.
//
// ALLOWED_ORIGINS is a comma-separated list of the app's own web origins,
// e.g. "https://kincare.app,https://www.kincare.app,http://localhost:5173".
// When it is set, only those origins get CORS access and only URLs on those
// origins are accepted as Stripe success/cancel redirects. When it is NOT set
// we keep the old permissive CORS behaviour so an existing deploy keeps
// working, but redirects must still be https (or http on localhost).

export const CORS_BASE = {
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

export function parseAllowedOrigins(raw: string | undefined | null): string[] {
  if (!raw) return []
  return raw
    .split(',')
    .map((s) => s.trim().replace(/\/+$/, ''))
    .filter(Boolean)
}

export function corsHeadersFor(origin: string | null | undefined, allowed: string[]): Record<string, string> {
  if (allowed.length === 0) return { ...CORS_BASE, 'Access-Control-Allow-Origin': '*' }
  const ok = origin && allowed.includes(origin)
  // Unknown origin: reflect the first allowed origin, so the browser blocks the read.
  return { ...CORS_BASE, 'Access-Control-Allow-Origin': ok ? origin! : allowed[0], Vary: 'Origin' }
}

function isLocalhost(host: string): boolean {
  return host === 'localhost' || host === '127.0.0.1'
}

/** True when `url` is safe to hand to Stripe as a success/cancel redirect. */
export function isAllowedRedirect(url: unknown, allowed: string[]): boolean {
  if (typeof url !== 'string' || url.length > 2048) return false
  let parsed: URL
  try {
    parsed = new URL(url)
  } catch {
    return false
  }
  if (parsed.username || parsed.password) return false
  if (allowed.length > 0) return allowed.includes(parsed.origin)
  if (parsed.protocol === 'https:') return true
  return parsed.protocol === 'http:' && isLocalhost(parsed.hostname)
}
