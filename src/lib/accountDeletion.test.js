import { describe, it, expect } from 'vitest'
import { deletionFailure } from './accountDeletion'

describe('deletionFailure', () => {
  it('asks the carer to verify when the server refuses (403)', () => {
    expect(deletionFailure({ context: { status: 403 } }).kind).toBe('show')
  })

  it('falls back to a deletion request when the function is missing or down', () => {
    expect(deletionFailure({ context: { status: 404 } }).kind).toBe('fallback')
    expect(deletionFailure({ context: { status: 502 } }).kind).toBe('fallback')
    expect(deletionFailure(new Error('Failed to fetch')).kind).toBe('fallback')
    expect(deletionFailure(undefined).kind).toBe('fallback')
  })
})
