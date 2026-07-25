import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor, fireEvent } from '@testing-library/react'
import RequireMfa from './RequireMfa'

// The gate reads the factor list (authoritative, a server round trip) and the
// assurance level (the signed `aal` claim), so those are what we stub.
const assuranceLevel = vi.fn()
const listFactors = vi.fn()
const logout = vi.fn()

vi.mock('@/api/client', () => ({
  isBackendConfigured: () => true,
  api: {
    auth: {
      logout: (...args) => logout(...args),
      mfa: {
        assuranceLevel: () => assuranceLevel(),
        listFactors: () => listFactors(),
      },
    },
  },
}))

const Protected = () => <div>child records</div>
const verified = [{ id: 'f1', factor_type: 'totp', status: 'verified' }]

describe('RequireMfa', () => {
  beforeEach(() => {
    assuranceLevel.mockReset()
    listFactors.mockReset()
    logout.mockReset()
  })

  it('lets a carer who has never enrolled straight through', async () => {
    // No verified factor — matching the graceful half of public.mfa_satisfied()
    // in migration 0006. Nothing to step up to, so nothing to ask for.
    listFactors.mockResolvedValue([])
    assuranceLevel.mockResolvedValue({ currentLevel: 'aal1', nextLevel: 'aal1' })
    render(<RequireMfa><Protected /></RequireMfa>)
    expect(await screen.findByText('child records')).toBeInTheDocument()
  })

  it('challenges a carer who has a verified factor but an aal1 session', async () => {
    listFactors.mockResolvedValue(verified)
    assuranceLevel.mockResolvedValue({ currentLevel: 'aal1', nextLevel: 'aal2' })
    render(<RequireMfa><Protected /></RequireMfa>)
    expect(await screen.findByText(/Verify it/i)).toBeInTheDocument()
    expect(screen.queryByText('child records')).not.toBeInTheDocument()
  })

  it('lets a stepped-up session through', async () => {
    listFactors.mockResolvedValue(verified)
    assuranceLevel.mockResolvedValue({ currentLevel: 'aal2', nextLevel: 'aal2' })
    render(<RequireMfa><Protected /></RequireMfa>)
    expect(await screen.findByText('child records')).toBeInTheDocument()
  })

  // The regression this pins down: auth-js derives `nextLevel` from
  // session.user.factors, and GoTrue does not reliably repopulate that array on
  // a REFRESHED token. An enrolled carer's hourly token refresh therefore
  // reported nextLevel:'aal1' — and the gate, reading only nextLevel, opened.
  it('still challenges when a refreshed token reports nextLevel aal1 but a factor exists', async () => {
    listFactors.mockResolvedValue(verified)
    assuranceLevel.mockResolvedValue({ currentLevel: 'aal1', nextLevel: 'aal1' })
    render(<RequireMfa><Protected /></RequireMfa>)
    expect(await screen.findByText(/Verify it/i)).toBeInTheDocument()
    expect(screen.queryByText('child records')).not.toBeInTheDocument()
  })

  // Previously asserted the opposite ("fails OPEN … RLS is the real gate"). An
  // unreadable answer is not an answer: a failed request is the one condition an
  // attacker can reliably manufacture, so it must never be what opens the door.
  it('fails CLOSED when the assurance check errors, without stranding anyone', async () => {
    assuranceLevel.mockRejectedValue(new Error('network'))
    listFactors.mockRejectedValue(new Error('network'))
    render(<RequireMfa><Protected /></RequireMfa>)

    await waitFor(() =>
      expect(screen.getByText(/couldn.t check your security settings/i)).toBeInTheDocument()
    )
    expect(screen.queryByText('child records')).not.toBeInTheDocument()
    // Not a dead end: the carer can retry or leave. Failing closed must never
    // mean an unpassable challenge screen for someone with no authenticator.
    expect(screen.getByRole('button', { name: /try again/i })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /sign out/i })).toBeInTheDocument()
  })

  it('recovers to the app once a retry succeeds', async () => {
    listFactors.mockRejectedValueOnce(new Error('network')).mockResolvedValue([])
    assuranceLevel.mockRejectedValueOnce(new Error('network'))
      .mockResolvedValue({ currentLevel: 'aal1', nextLevel: 'aal1' })
    render(<RequireMfa><Protected /></RequireMfa>)

    const retry = await screen.findByRole('button', { name: /try again/i })
    fireEvent.click(retry)
    expect(await screen.findByText('child records')).toBeInTheDocument()
  })
})
