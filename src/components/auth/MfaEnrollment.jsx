import { useState, useEffect, useCallback } from "react";
import { api } from "@/api/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ShieldCheck, ShieldOff, Loader2, Smartphone, KeyRound, AlertTriangle } from "lucide-react";

// Enrol, remove and re-key the second factor. Lives in Settings; the challenge
// side of the flow is src/components/auth/MfaChallenge.jsx.
//
// Recovery codes are issued as the LAST step of enrolment, not as an optional
// extra, because this is the one app where losing the authenticator is terminal:
// KinCare rows are owner-scoped with no household model, so no second carer,
// caseworker or admin can open that child's record on the carer's behalf.
export default function MfaEnrollment({ onChange }) {
  const [factors, setFactors] = useState([]);
  const [remaining, setRemaining] = useState(null);
  const [loading, setLoading] = useState(true);
  const [enrolling, setEnrolling] = useState(null); // { factorId, qrCode, secret }
  const [code, setCode] = useState("");
  const [freshCodes, setFreshCodes] = useState(null); // shown once, never again
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [codesError, setCodesError] = useState("");

  const verified = factors.find((f) => f.status === "verified");

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      setFactors(await api.auth.mfa.listFactors());
    } catch (err) {
      setError(err?.message || "Could not check your security settings.");
    }
    try {
      const status = await api.auth.recovery.status();
      setRemaining(status?.remaining ?? null);
    } catch {
      setRemaining(null); // function not deployed / offline — surfaced below
    }
    setLoading(false);
  }, []);

  useEffect(() => { refresh(); }, [refresh]);

  const issueCodes = useCallback(async () => {
    setCodesError("");
    try {
      const result = await api.auth.recovery.generate();
      setFreshCodes(result?.codes || []);
      setRemaining(result?.remaining ?? (result?.codes || []).length);
    } catch (err) {
      setCodesError(err?.message || "Recovery codes could not be created.");
    }
  }, []);

  const startEnroll = async () => {
    setBusy(true);
    setError("");
    try {
      setEnrolling(await api.auth.mfa.enroll());
    } catch (err) {
      setError(err?.message || "Could not start setup. Two-step verification may not be enabled on this project yet.");
    } finally {
      setBusy(false);
    }
  };

  const confirmEnroll = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      await api.auth.mfa.verify(enrolling.factorId, code);
      setEnrolling(null);
      setCode("");
      await api.auth.security.record("mfa_enrolled");
      // The session is aal2 at exactly this moment, which is the only time the
      // server will mint recovery codes. Do it now, before anything can fail.
      await issueCodes();
      await refresh();
      onChange?.();
    } catch (err) {
      setError(err?.message || "That code did not match. Check your app and try again.");
    } finally {
      setBusy(false);
    }
  };

  const removeFactor = async () => {
    setBusy(true);
    setError("");
    try {
      await api.auth.mfa.unenroll(verified.id);
      await api.auth.security.record("mfa_removed");
      setFreshCodes(null);
      await refresh();
      onChange?.();
    } catch (err) {
      setError(err?.message || "Could not remove the authenticator.");
    } finally {
      setBusy(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center gap-2 px-4 py-3.5 text-sm text-muted-foreground">
        <Loader2 className="w-4 h-4 animate-spin" /> Checking…
      </div>
    );
  }

  return (
    <div className="px-4 py-3.5 space-y-3">
      <div className="flex items-start gap-3">
        {verified
          ? <ShieldCheck className="w-4 h-4 text-primary mt-0.5 shrink-0" />
          : <ShieldOff className="w-4 h-4 text-muted-foreground mt-0.5 shrink-0" />}
        <div className="min-w-0">
          <p className="text-sm text-foreground">
            Two-step verification is <strong>{verified ? "on" : "off"}</strong>
          </p>
          <p className="text-xs text-muted-foreground mt-0.5">
            {verified
              ? "Your child's records stay locked even if someone learns your password."
              : "Add a code from an authenticator app so a stolen password is not enough to open a child's records."}
          </p>
        </div>
      </div>

      {/* Recovery codes, shown exactly once. */}
      {freshCodes && (
        <div className="rounded-xl border border-primary/30 bg-primary/5 p-4 space-y-2">
          <p className="text-sm font-semibold text-foreground">Save your recovery codes now</p>
          <p className="text-xs text-muted-foreground">
            Each code works once. They are the only way back in if you lose your phone —
            no one at KinCare can open your records for you. Print them or put them somewhere safe.
          </p>
          <ul className="grid grid-cols-2 gap-1.5 font-mono text-xs text-foreground py-1">
            {freshCodes.map((c) => <li key={c}>{c}</li>)}
          </ul>
          <Button variant="outline" size="sm" onClick={() => setFreshCodes(null)}>
            I have saved them
          </Button>
        </div>
      )}

      {codesError && (
        <div className="rounded-xl border border-destructive/30 bg-destructive/5 p-3 space-y-2">
          <p className="text-xs text-destructive flex items-start gap-1.5">
            <AlertTriangle className="w-3.5 h-3.5 mt-px shrink-0" />
            <span>
              Recovery codes could not be created ({codesError}). Without them, losing your phone
              means losing access to these records. Try again, or turn two-step verification off
              until this is fixed.
            </span>
          </p>
          <Button variant="outline" size="sm" onClick={issueCodes}>Try again</Button>
        </div>
      )}

      {enrolling ? (
        <form onSubmit={confirmEnroll} className="space-y-3">
          {enrolling.qrCode && (
            <img
              src={enrolling.qrCode}
              alt="Scan this QR code with your authenticator app"
              className="w-40 h-40 rounded-xl border border-border bg-white p-2"
            />
          )}
          {enrolling.secret && (
            <p className="text-[11px] text-muted-foreground break-all">
              Can&apos;t scan? Enter this key manually: <span className="font-mono">{enrolling.secret}</span>
            </p>
          )}
          <div>
            <Label htmlFor="enroll-code" className="text-xs">Enter the 6-digit code to confirm</Label>
            <Input
              id="enroll-code"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              required
              className="tracking-[0.3em] max-w-[10rem]"
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
            />
          </div>
          <div className="flex gap-2">
            <Button type="submit" size="sm" disabled={busy || code.length < 6}>
              {busy ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Confirming…</> : "Turn on"}
            </Button>
            <Button type="button" variant="ghost" size="sm" onClick={() => { setEnrolling(null); setCode(""); }}>
              Cancel
            </Button>
          </div>
        </form>
      ) : verified ? (
        <div className="space-y-2">
          <p className="text-xs text-muted-foreground flex items-center gap-1.5">
            <KeyRound className="w-3.5 h-3.5" />
            {remaining === null
              ? "Recovery codes: unavailable right now"
              : `${remaining} recovery code${remaining === 1 ? "" : "s"} left`}
          </p>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" size="sm" onClick={issueCodes} disabled={busy}>
              Create new recovery codes
            </Button>
            <Button variant="ghost" size="sm" className="text-destructive" onClick={removeFactor} disabled={busy}>
              Turn off
            </Button>
          </div>
        </div>
      ) : (
        <Button size="sm" onClick={startEnroll} disabled={busy} className="gap-2">
          <Smartphone className="w-4 h-4" /> {busy ? "Starting…" : "Set up authenticator app"}
        </Button>
      )}

      {error && <p role="alert" className="text-xs text-destructive">{error}</p>}
    </div>
  );
}
