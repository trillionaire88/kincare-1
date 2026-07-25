import { useState, useEffect, useCallback } from "react";
import { api } from "@/api/client";
import { Button } from "@/components/ui/button";
import MfaEnrollment from "./MfaEnrollment";
import { LogOut, History, Loader2 } from "lucide-react";

// Plain-English labels for the auth_security_events vocabulary (migration 0007).
const EVENT_LABELS = {
  sign_in: "Signed in",
  mfa_enrolled: "Two-step verification turned on",
  mfa_removed: "Two-step verification turned off",
  recovery_codes_generated: "New recovery codes created",
  recovery_code_used: "Recovery code used",
  signed_out_other_devices: "Signed out other devices",
};

function formatWhen(iso) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleString(undefined, {
    day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit",
  });
}

export default function SecuritySettings() {
  const [events, setEvents] = useState([]);
  const [loadingEvents, setLoadingEvents] = useState(true);
  const [signingOut, setSigningOut] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  const loadEvents = useCallback(async () => {
    setLoadingEvents(true);
    try {
      setEvents(await api.auth.security.recentEvents(10));
    } catch {
      setEvents([]);
    }
    setLoadingEvents(false);
  }, []);

  useEffect(() => { loadEvents(); }, [loadEvents]);

  const signOutOthers = async () => {
    setSigningOut(true);
    setError("");
    setNotice("");
    try {
      await api.auth.signOutOtherDevices();
      setNotice("Every other device has been signed out. This one is still signed in.");
      await loadEvents();
    } catch (err) {
      setError(err?.message || "Could not sign out your other devices.");
    } finally {
      setSigningOut(false);
    }
  };

  return (
    <div>
      <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2 px-1">Security</p>
      <div className="bg-card rounded-2xl border border-border divide-y divide-border overflow-hidden">
        <MfaEnrollment onChange={loadEvents} />

        {/* Session management. Be straight about what this does and does not do. */}
        <div className="px-4 py-3.5 space-y-2">
          <p className="text-sm text-foreground">Signed in somewhere you don&apos;t recognise?</p>
          <p className="text-xs text-muted-foreground">
            This signs out every other phone, tablet and browser immediately and keeps you signed in here.
            KinCare cannot show a live list of devices or sign out one of them on its own — signing out
            all of them is the only thing that genuinely revokes access, so that is what this button does.
          </p>
          {notice && <p className="text-xs text-primary">{notice}</p>}
          {error && <p role="alert" className="text-xs text-destructive">{error}</p>}
          <Button variant="outline" size="sm" onClick={signOutOthers} disabled={signingOut} className="gap-2">
            {signingOut
              ? <><Loader2 className="w-4 h-4 animate-spin" /> Signing out…</>
              : <><LogOut className="w-4 h-4" /> Sign out all other devices</>}
          </Button>
        </div>

        {/* Activity log — a record of events, not a device list. */}
        <div className="px-4 py-3.5 space-y-2">
          <p className="text-sm text-foreground flex items-center gap-2">
            <History className="w-4 h-4 text-muted-foreground" /> Recent account activity
          </p>
          {loadingEvents ? (
            <p className="text-xs text-muted-foreground">Loading…</p>
          ) : events.length === 0 ? (
            <p className="text-xs text-muted-foreground">Nothing recorded yet.</p>
          ) : (
            <ul className="space-y-1.5">
              {events.map((e) => (
                <li key={e.id} className="text-xs text-muted-foreground">
                  <span className="text-foreground">{EVENT_LABELS[e.event] || e.event}</span>
                  {e.device_label ? ` · ${e.device_label}` : ""}
                  {` · ${formatWhen(e.occurred_at)}`}
                </li>
              ))}
            </ul>
          )}
          <p className="text-[10px] text-muted-foreground">
            Recorded by the KinCare app itself, so treat it as a helpful hint rather than proof —
            it will not show activity from a tool that bypasses the app.
          </p>
        </div>
      </div>
    </div>
  );
}
