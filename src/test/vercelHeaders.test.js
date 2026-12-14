import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const config = JSON.parse(readFileSync(fileURLToPath(new URL('../../vercel.json', import.meta.url)), 'utf8'))

function headersForAllRoutes() {
  const entry = (config.headers || []).find((h) => h.source === '/(.*)')
  return Object.fromEntries((entry?.headers || []).map((h) => [h.key.toLowerCase(), h.value]))
}

describe('vercel.json security headers', () => {
  it('keeps the SPA rewrite', () => {
    expect(config.rewrites).toEqual([{ source: '/(.*)', destination: '/index.html' }])
  })

  it('sends the baseline security headers on every route', () => {
    const h = headersForAllRoutes()
    expect(h['strict-transport-security']).toMatch(/max-age=\d+/)
    expect(h['x-content-type-options']).toBe('nosniff')
    expect(h['x-frame-options']).toBe('DENY')
    expect(h['referrer-policy']).toBeTruthy()
  })

  it('has a CSP that blocks framing and inline/third-party scripts but allows Supabase', () => {
    const csp = headersForAllRoutes()['content-security-policy']
    expect(csp).toContain("frame-ancestors 'none'")
    expect(csp).toContain("object-src 'none'")
    expect(csp).toMatch(/script-src 'self'(;|$)/)
    expect(csp).toContain('https://*.supabase.co')
    expect(csp).toContain('https://fonts.googleapis.com')
  })
})
