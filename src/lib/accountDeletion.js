// What the Settings screen does when the delete-account edge function fails.
//
// - 403: the carer has an authenticator and this session has not verified it.
//   Tell them to verify first and stop.
// - Anything else (function not deployed yet, network, Stripe or auth outage):
//   fall back to filing a deletion request, which support completes by hand.
//   That keeps the old, slower path working so a carer is never left with a
//   button that does nothing.

export function deletionFailure(error) {
  const status = Number(error?.context?.status ?? error?.status ?? 0)
  if (status === 403) {
    return { kind: 'show', message: 'Verify your authenticator code (Settings > Security) and try again, or email us via Contact Support.' }
  }
  return { kind: 'fallback' }
}

export default deletionFailure
