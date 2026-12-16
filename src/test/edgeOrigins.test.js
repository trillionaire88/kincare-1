import { describe, it, expect } from 'vitest'
import {
  parseAllowedOrigins,
  corsHeadersFor,
  isAllowedRedirect,
} from '../../supabase/functions/_shared/origins.ts'

const allowed = parseAllowedOrigins(' https://kincare.app/, http://localhost:5173 ,')

describe('edge function origin rules', () => {
  it('parses a comma-separated allow-list', () => {
    expect(allowed).toEqual(['https://kincare.app', 'http://localhost:5173'])
    expect(parseAllowedOrigins(undefined)).toEqual([])
  })

  it('only reflects allowed origins in CORS', () => {
    expect(corsHeadersFor('https://kincare.app', allowed)['Access-Control-Allow-Origin']).toBe('https://kincare.app')
    expect(corsHeadersFor('https://evil.example', allowed)['Access-Control-Allow-Origin']).toBe('https://kincare.app')
    expect(corsHeadersFor(null, allowed)['Access-Control-Allow-Origin']).toBe('https://kincare.app')
  })

  it('keeps the old wildcard when no allow-list is configured', () => {
    expect(corsHeadersFor('https://anything.example', [])['Access-Control-Allow-Origin']).toBe('*')
  })

  it('rejects checkout redirects to other sites', () => {
    expect(isAllowedRedirect('https://kincare.app/settings?checkout=success', allowed)).toBe(true)
    expect(isAllowedRedirect('https://evil.example/phish', allowed)).toBe(false)
    expect(isAllowedRedirect('https://kincare.app.evil.example/', allowed)).toBe(false)
    expect(isAllowedRedirect('javascript:alert(1)', allowed)).toBe(false)
    expect(isAllowedRedirect(undefined, allowed)).toBe(false)
  })

  it('without an allow-list, still requires https (or http on localhost)', () => {
    expect(isAllowedRedirect('https://kincare.app/x', [])).toBe(true)
    expect(isAllowedRedirect('http://localhost:5173/x', [])).toBe(true)
    expect(isAllowedRedirect('http://evil.example/x', [])).toBe(false)
    expect(isAllowedRedirect('https://user:pw@kincare.app/', [])).toBe(false)
    expect(isAllowedRedirect('not a url', [])).toBe(false)
  })
})
