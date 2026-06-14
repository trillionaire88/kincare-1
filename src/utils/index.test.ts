import { describe, it, expect } from 'vitest'
import { createPageUrl } from './index'

describe('createPageUrl', () => {
  it('prefixes a leading slash', () => {
    expect(createPageUrl('Home')).toBe('/Home')
  })

  it('replaces spaces with dashes', () => {
    expect(createPageUrl('Court Case')).toBe('/Court-Case')
  })

  it('replaces every space, not just the first', () => {
    expect(createPageUrl('Contact Support Page')).toBe('/Contact-Support-Page')
  })

  it('handles an empty string', () => {
    expect(createPageUrl('')).toBe('/')
  })

  it('leaves a slug without spaces unchanged apart from the prefix', () => {
    expect(createPageUrl('life-story')).toBe('/life-story')
  })
})
