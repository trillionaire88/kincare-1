import { useState } from "react";
import { api } from "@/api/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Heart, Loader2, KeyRound, ShieldCheck } from "lucide-react";

// Full-screen step-up prompt. Shown by RequireMfa when the carer has a verified
// authenticator but this session is still aal1 — after a password sign-in, and
// after the OAuth callback drops them straight onto an app route.
//
// This screen is convenience, not security. Their records are already unreadable
// at aal1 because public.mfa_satisfied() says so in RLS (migration 0006); this
// just replaces a wall of empty screens with something a carer can act on.
export default function MfaChallenge({ onVerified }) {
  const [mode, setMode] = useState("totp"); // 'totp' | 'recovery'
  const [code, setCode] = useState("");
  const [recoveryCode, setRecoveryCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const handleTotp = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const factors = await api.auth.mfa.listFactors();
      const totp = factors.find((f) => f.status === "verified");
      if (!totp) {
        setError("No authenticator is set up on this account.");
        return;
      }
      await api.auth.mfa.verify(totp.id, code);
      onVerified?.();
    } catch (err) {
      setError(err?.message || "That code did not match. Check your app and try again.");
    } finally {
      setBusy(false);
    }
  };

  const handleRecovery = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      await api.auth.recovery.redeem(recoveryCode);
      // Redeeming removes the lost authenticator, so this session is allowed
      // through again. Nudge them to set up a new one straight away.
      setNotice("Recovery code accepted. Two-step verification is now off — set it up again from Settings as soon as you can.");
      onVerified?.();
    } catch (err) {
      setError(err?.message || "That recovery code was not accepted.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-6">
      <div className="w-full max-w-sm">
        <div className="text-center mb-8">
          <div className="w-14 h-14 rounded-2xl bg-primary flex items-center justify-center mx-auto mb-3">
            <Heart className="w-7 h-7 text-primary-foreground fill-current" />
          </div>
          <h1 className="text-2xl font-bold text-foreground font-merriweather">Verify it&apos;s you</h1>
          <p className="text-sm text-muted-foreground mt-1">
            This account is protected with two-step verification.
          </p>
        </div>

        {notice && (
          <div className="mb-4 rounded-xl border border-primary/30 bg-primary/5 px-4 py-3 text-xs text-foreground">
            {notice}
          </div>
        )}

        {mode === "totp" ? (
          <form onSubmit={handleTotp} className="space-y-3">
            <div>
              <Label htmlFor="mfa-code" className="text-xs">6-digit code from your authenticator app</Label>
              <Input
                id="mfa-code"
                inputMode="numeric"
                autoComplete="one-time-code"
                autoFocus
                maxLength={6}
                required
                className="text-center text-xl tracking-[0.4em]"
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
              />
            </div>
            {error && <p role="alert" className="text-xs text-destructive">{error}</p>}
            <Button type="submit" className="w-full" disabled={busy || code.length < 6}>
              {busy ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Verifying…</> : <><ShieldCheck className="w-4 h-4 mr-2" /> Verify</>}
            </Button>
          </form>
        ) : (
          <form onSubmit={handleRecovery} className="space-y-3">
            <div>
              <Label htmlFor="recovery-code" className="text-xs">Recovery code</Label>
              <Input
                id="recovery-code"
                autoComplete="off"
                autoFocus
                required
                placeholder="ABCDE-FGHJK"
                className="text-center tracking-widest uppercase"
                value={recoveryCode}
                onChange={(e) => setRecoveryCode(e.target.value)}
              />
              <p className="text-[11px] text-muted-foreground mt-1.5">
                Using a code removes your current authenticator so you can get back in, then set up a new one.
              </p>
            </div>
            {error && <p role="alert" className="text-xs text-destructive">{error}</p>}
            <Button type="submit" className="w-full" disabled={busy || recoveryCode.trim().length < 8}>
              {busy ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Checking…</> : <><KeyRound className="w-4 h-4 mr-2" /> Use recovery code</>}
            </Button>
          </form>
        )}

        <p className="text-center text-xs text-muted-foreground mt-4">
          <button
            type="button"
            className="text-primary underline"
            onClick={() => { setMode(mode === "totp" ? "recovery" : "totp"); setError(""); }}
          >
            {mode === "totp" ? "Lost your phone? Use a recovery code" : "Use my authenticator app instead"}
          </button>
        </p>

        {/* Escape hatch: never strand someone on a screen they cannot pass. */}
        <p className="text-center text-[11px] text-muted-foreground mt-6">
          <button type="button" className="underline" onClick={() => api.auth.logout(`${window.location.origin}/login`)}>
            Sign out
          </button>
        </p>
      </div>
    </div>
  );
}
