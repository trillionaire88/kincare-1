import { useState, useEffect, useCallback } from "react";
import { api, isBackendConfigured } from "@/api/client";
import { Button } from "@/components/ui/button";
import { ShieldAlert } from "lucide-react";
import MfaChallenge from "./MfaChallenge";

// Step-up gate for the authenticated shell.
//
// It wraps <Layout/> rather than living in Login.jsx on purpose: the OAuth
// callback returns to an app route directly, so a Google/Apple sign-in never
// passes back through the login form. Sitting here also covers BOTH auth reads
// in this app — RequireAuth's AuthContext and Layout's own api.auth.me() — since
// neither renders until this resolves.
//
// It never forces ENROLMENT, only a challenge. Enrolment is opt-in from Settings
// because KinCare rows are owner-scoped with no household model: making a second
// factor compulsory would put a carer one lost phone away from losing access to a
// child's medication schedule, with no one able to open it for them.
//
// ── Why this fails CLOSED, and why that does not strand anybody ──────────────
//
// This gate used to `catch { setState("ok") }` — any error and the shell
// rendered. The argument for it was that RLS (migration 0006) is the real
// authority, so a client-side slip costs nothing. That argument is half right
// and the half it gets wrong is the important one: an unreadable answer is not
// an answer, and "we could not check" is exactly the state an attacker can
// manufacture by making one request fail. Building the habit of treating a
// failed read as permission is how the same shape ends up somewhere that has no
// RLS behind it.
//
// The stranding fear was real but the remedy was wrong. Failing closed does NOT
// mean showing a challenge screen to someone with no authenticator — that IS an
// unpassable door. It means showing neither: a third state that says what
// happened, offers a retry, and offers sign-out. Nobody is trapped, and no
// unproven session gets the child's record.
export default function RequireMfa({ children }) {
  const [state, setState] = useState("checking"); // checking | challenge | blocked | ok

  const check = useCallback(async () => {
    setState("checking");
    if (!isBackendConfigured()) {
      setState("ok");
      return;
    }
    try {
      // Enrolment is decided by the FACTOR LIST first, and deliberately not by
      // getAuthenticatorAssuranceLevel()'s `nextLevel` alone. nextLevel is
      // computed by auth-js from `session.user.factors`, which GoTrue does not
      // reliably repopulate on a REFRESHED token — so on the hour, for an
      // enrolled carer, nextLevel silently reads 'aal1' and the old code waved
      // them straight in. listFactors() is a round trip to the server and
      // answers the same question authoritatively.
      const [factors, { currentLevel }] = await Promise.all([
        api.auth.mfa.listFactors(),
        api.auth.mfa.assuranceLevel(),
      ]);
      const enrolled = factors.some((f) => f?.status === "verified");
      // `currentLevel` comes from the signed `aal` claim, so it is trustworthy
      // in the direction that matters: only an actual 'aal2' clears the gate.
      setState(enrolled && currentLevel !== "aal2" ? "challenge" : "ok");
    } catch {
      setState("blocked");
    }
  }, []);

  useEffect(() => { check(); }, [check]);

  if (state === "checking") {
    return (
      <div className="fixed inset-0 flex items-center justify-center">
        <div
          className="w-8 h-8 border-4 border-primary/20 border-t-primary rounded-full animate-spin"
          role="status"
          aria-label="Checking two-step verification"
        />
      </div>
    );
  }

  if (state === "blocked") {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center px-6">
        <div className="w-full max-w-sm text-center">
          <div className="w-14 h-14 rounded-2xl bg-muted flex items-center justify-center mx-auto mb-3">
            <ShieldAlert className="w-7 h-7 text-muted-foreground" />
          </div>
          <h1 className="text-2xl font-bold text-foreground font-merriweather">
            We couldn&apos;t check your security settings
          </h1>
          <p className="text-sm text-muted-foreground mt-2">
            This is almost always a dropped connection. Nothing on the account has
            changed — the records stay closed until we can check.
          </p>
          <Button className="w-full mt-6" onClick={check}>Try again</Button>
          <p className="text-center text-[11px] text-muted-foreground mt-6">
            <button
              type="button"
              className="underline"
              onClick={() => api.auth.logout(`${window.location.origin}/login`)}
            >
              Sign out
            </button>
          </p>
        </div>
      </div>
    );
  }

  if (state === "challenge") return <MfaChallenge onVerified={check} />;
  return children;
}
