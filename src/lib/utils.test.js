import { describe, it, expect } from 'vitest'
import { cn, isIframe } from './utils'

describe('cn', () => {
  it('joins simple class names', () => {
    expect(cn('a', 'b')).toBe('a b')
  })

  it('drops falsy values (clsx behaviour)', () => {
    expect(cn('a', false, null, undefined, 'b')).toBe('a b')
  })

  it('supports conditional object syntax', () => {
    expect(cn('base', { active: true, disabled: false })).toBe('base active')
  })

  it('dedupes conflicting tailwind utilities, last one wins (twMerge)', () => {
    expect(cn('p-2', 'p-4')).toBe('p-4')
    expect(cn('text-red-500', 'text-blue-500')).toBe('text-blue-500')
  })
})

describe('isIframe', () => {
  it('is false when not embedded (jsdom: self === top)', () => {
    expect(isIframe).toBe(false)
  })
})
