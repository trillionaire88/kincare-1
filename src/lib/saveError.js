// Turns a failed write into one honest sentence a carer can act on.
//
// Every "Add"/"Save" handler in KinCare used to `await` the write with no catch.
// When the write failed — offline, session expired, RLS refusal, the free-plan
// child-limit trigger — the promise rejected, the line that cleared `saving`
// never ran, and the button sat on "Saving…" forever with nothing said. From the
// carer's side that is indistinguishable from a button that does nothing. Every
// handler now catches and shows the string this returns.
//
// It never claims something was saved. Each branch says plainly that nothing was.

export function describeSaveError(
  error,
  fallback = 'That could not be saved. Check your connection and try again.',
) {
  const message = String(error?.message || '')

  // Raised by public.enforce_child_limit() (migration 0003) — the authoritative
  // server-side plan cap, which fires even if the client-side gate is stale.
  if (message.includes('CHILD_LIMIT_REACHED')) {
    return 'Your current plan covers one child record, so this was not added. Open Plans & pricing to add more children.'
  }
  if (/not configured/i.test(message)) {
    return 'KinCare is not connected to its server yet, so nothing was saved.'
  }
  if (/not authenticated|jwt|session/i.test(message)) {
    return 'Your session has ended, so nothing was saved. Sign in again and re-enter this.'
  }
  if (/failed to fetch|network|offline/i.test(message)) {
    return 'There was no connection to the server, so nothing was saved. Check your internet and try again.'
  }
  return fallback
}

export default describeSaveError
