import { afterEach, describe, it, expect, vi } from 'vitest'
import {
  IDLE_LIMITS,
  LAST_ACTIVE_KEY,
  clearLastActive,
  idleLimitMs,
  idleTierForPath,
  isExpired,
  readLastActive,
  resolveLastActivity,
  writeLastActive,
} from './session'

const MIN = 60_000

describe('idleTierForPath', () => {
  it('treats every child-record screen as privileged', () => {
    for (const p of ['/', '/care', '/court-case', '/life-story', '/network']) {
      expect(idleTierForPath(p), p).toBe('privileged')
    }
  })

  it('treats the account/legal shelf as standard — no child data on screen', () => {
    for (const p of ['/settings', '/settings/help', '/legal/privacy', '/pricing']) {
      expect(idleTierForPath(p), p).toBe('standard')
    }
  })

  it('does not let a lookalike prefix borrow the relaxed window', () => {
    expect(idleTierForPath('/settings-for-child')).toBe('privileged')
  })

  it('fails closed on a missing or malformed path', () => {
    expect(idleTierForPath(undefined)).toBe('privileged')
    expect(idleTierForPath('care')).toBe('privileged')
  })
})

describe('idleLimitMs', () => {
  it('gives child-record screens the tight 15-minute window', () => {
    expect(idleLimitMs('privileged')).toBe(15 * MIN)
  })
  it('gives the account shelf 30 minutes', () => {
    expect(idleLimitMs('standard')).toBe(30 * MIN)
  })
  it('falls back to the tightest limit for an unknown tier', () => {
    expect(idleLimitMs(undefined)).toBe(IDLE_LIMITS.default)
    expect(idleLimitMs('something')).toBe(IDLE_LIMITS.default)
  })
})

describe('isExpired', () => {
  const t0 = new Date('2026-07-25T10:00:00Z').getTime()

  it('is false right up to the limit', () => {
    expect(isExpired(t0, t0 + idleLimitMs('privileged') - 1, 'privileged')).toBe(false)
  })

  it('is true once the limit is passed', () => {
    expect(isExpired(t0, t0 + idleLimitMs('privileged') + 1, 'privileged')).toBe(true)
  })

  it('expires a care screen sooner than the settings shelf for the same gap', () => {
    const gap = t0 + 20 * MIN
    expect(isExpired(t0, gap, 'privileged')).toBe(true)
    expect(isExpired(t0, gap, 'standard')).toBe(false)
  })

  it('treats a missing lastActiveAt as fresh, never expired', () => {
    expect(isExpired(null, t0, 'privileged')).toBe(false)
    expect(isExpired(undefined, t0, 'standard')).toBe(false)
  })
})

describe('shared last-activity anchor', () => {
  afterEach(() => {
    vi.restoreAllMocks()
    clearLastActive()
  })

  it('publishes activity where every other tab can read it', () => {
    writeLastActive(1234)
    expect(window.localStorage.getItem(LAST_ACTIVE_KEY)).toBe('1234')
    expect(readLastActive()).toBe(1234)
  })

  it('keeps an in-memory clock when localStorage throws, so the cap still exists', () => {
    vi.spyOn(window.localStorage, 'setItem').mockImplementation(() => {
      throw new Error('blocked')
    })
    vi.spyOn(window.localStorage, 'getItem').mockImplementation(() => {
      throw new Error('blocked')
    })
    writeLastActive(5000)
    // Not a silent fail-open: the read still answers, so isExpired() can bite.
    expect(readLastActive()).toBe(5000)
    expect(isExpired(readLastActive(), 5000 + 16 * MIN, 'privileged')).toBe(true)
  })

  it('clears the anchor on sign-out', () => {
    writeLastActive(1234)
    clearLastActive()
    expect(readLastActive()).toBe(null)
  })
})

describe('resolveLastActivity', () => {
  it('lets a busy tab keep a quiet background tab alive (the bug this fixes)', () => {
    const backgroundTabRef = 1_000
    const otherTabPublished = 900_000
    expect(resolveLastActivity({ stored: otherTabPublished, fallback: backgroundTabRef }))
      .toBe(otherTabPublished)
  })

  it('does not expire a tab early inside its own throttle window', () => {
    // This tab has typed since its last (throttled) write; storage is behind.
    expect(resolveLastActivity({ stored: 1_000, fallback: 9_000 })).toBe(9_000)
  })

  it('falls back to the in-tab value when storage is unreadable', () => {
    expect(resolveLastActivity({ stored: null, fallback: 42 })).toBe(42)
    expect(resolveLastActivity({ stored: undefined, fallback: 42 })).toBe(42)
  })

  it('uses the stored value when this tab has nothing of its own', () => {
    expect(resolveLastActivity({ stored: 42, fallback: null })).toBe(42)
  })

  it('is null only when neither side knows anything', () => {
    expect(resolveLastActivity({ stored: null, fallback: null })).toBe(null)
    expect(resolveLastActivity()).toBe(null)
  })
})
