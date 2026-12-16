// Shared rules for the delete-account edge function.
//
// Pure helpers (no Deno APIs) so they can be unit-tested with Vitest.

export const DELETE_CONFIRMATION = 'DELETE'

export type DeletionCheck = {
  confirm: unknown
  aal: string
  hasVerifiedFactor: boolean
}

/**
 * Returns null when the account may be deleted, otherwise { status, error }.
 *
 * A carer who has turned on an authenticator must prove it (aal2) before the
 * account is wiped: otherwise anyone holding a password-only session on a
 * shared device could destroy every child record. A carer who never enrolled
 * has nothing stronger to give, so aal1 is enough for them (this mirrors
 * public.mfa_satisfied() in migration 0006).
 */
export function deletionBlockReason({ confirm, aal, hasVerifiedFactor }: DeletionCheck):
  { status: number; error: string } | null {
  if (confirm !== DELETE_CONFIRMATION) {
    return { status: 400, error: 'Type DELETE to confirm.' }
  }
  if (hasVerifiedFactor && aal !== 'aal2') {
    return {
      status: 403,
      error: 'Verify your authenticator code before deleting your account.',
    }
  }
  return null
}

/** Stripe subscription statuses that can still bill the carer. */
const BILLABLE = new Set(['active', 'trialing', 'past_due', 'unpaid', 'incomplete'])

/** Ids of the subscriptions that must be cancelled before the account goes. */
export function subscriptionsToCancel(subs: Array<{ id: string; status: string }>): string[] {
  return (subs || []).filter((s) => s && BILLABLE.has(s.status)).map((s) => s.id)
}
