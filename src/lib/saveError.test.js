import { describe, it, expect } from 'vitest'
import { describeSaveError } from './saveError'

describe('describeSaveError', () => {
  it('explains the plan cap raised by the child-limit trigger', () => {
    const err = new Error('CHILD_LIMIT_REACHED: the free plan allows 1 child record(s).')
    expect(describeSaveError(err)).toMatch(/one child record/i)
    expect(describeSaveError(err)).toMatch(/Plans & pricing/)
  })

  it('says nothing was saved when the backend is not configured', () => {
    expect(describeSaveError(new Error('Supabase backend not configured.'))).toMatch(/nothing was saved/i)
  })

  it('tells the carer to sign in again when the session has gone', () => {
    expect(describeSaveError(new Error('Not authenticated'))).toMatch(/sign in again/i)
  })

  it('names the connection when the request never reached the server', () => {
    expect(describeSaveError(new TypeError('Failed to fetch'))).toMatch(/no connection/i)
  })

  it('uses the caller fallback for anything unrecognised', () => {
    expect(describeSaveError(new Error('boom'), 'Custom fallback.')).toBe('Custom fallback.')
  })

  it('never claims success, whatever it is handed', () => {
    for (const input of [null, undefined, {}, new Error(''), 'a string']) {
      expect(describeSaveError(input)).toMatch(/could not be saved/i)
    }
  })
})
