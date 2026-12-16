import { describe, it, expect } from 'vitest'
import {
  deletionBlockReason,
  subscriptionsToCancel,
} from '../../supabase/functions/_shared/accountDeletion.ts'

describe('delete-account edge function rules', () => {
  it('requires the typed confirmation', () => {
    expect(deletionBlockReason({ confirm: 'delete', aal: 'aal2', hasVerifiedFactor: false })?.status).toBe(400)
    expect(deletionBlockReason({ confirm: undefined, aal: 'aal2', hasVerifiedFactor: false })?.status).toBe(400)
  })

  it('requires aal2 when the carer has an authenticator', () => {
    expect(deletionBlockReason({ confirm: 'DELETE', aal: 'aal1', hasVerifiedFactor: true })?.status).toBe(403)
    expect(deletionBlockReason({ confirm: 'DELETE', aal: 'aal2', hasVerifiedFactor: true })).toBeNull()
  })

  it('allows aal1 for a carer who never enrolled an authenticator', () => {
    expect(deletionBlockReason({ confirm: 'DELETE', aal: 'aal1', hasVerifiedFactor: false })).toBeNull()
  })

  it('cancels only subscriptions that can still bill', () => {
    expect(subscriptionsToCancel([
      { id: 'a', status: 'active' },
      { id: 'b', status: 'canceled' },
      { id: 'c', status: 'trialing' },
      { id: 'd', status: 'past_due' },
      { id: 'e', status: 'incomplete_expired' },
    ])).toEqual(['a', 'c', 'd'])
    expect(subscriptionsToCancel([])).toEqual([])
  })
})
