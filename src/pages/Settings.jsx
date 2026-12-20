import { buildPrintableRecord } from "@/lib/printableRecord";
import { useState } from "react";
import { Link } from "react-router-dom";
import { api } from "@/api/client";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import SecuritySettings from "@/components/auth/SecuritySettings";
import { useAuth } from "@/lib/AuthContext";
import { describeSaveError } from "@/lib/saveError";
import { deletionFailure } from "@/lib/accountDeletion";
import { CONTACT } from "@/config/app";
import {
  ChevronRight, FileText, Shield, Info, MessageSquare,
  Star, Trash2, Download, LogOut, Heart, CreditCard
} from "lucide-react";

const APP_VERSION = "1.0.0";

export default function Settings() {
  // Sign out through AuthContext rather than api.auth.logout() directly: it also
  // clears the shared idle-session timestamp and sends the carer to /login, so a
  // shared device is not left holding a stale "last active" anchor.
  const { logout } = useAuth();

  return (
    <div className="pb-8 space-y-6 px-4 pt-4">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-foreground font-merriweather">Settings</h1>
        <p className="text-sm text-muted-foreground mt-1">Manage your account and app preferences</p>
      </div>

      {/* Security: second factor, session revocation, account activity */}
      <SecuritySettings />

      {/* Legal */}
      <SettingsSection title="Legal">
        <SettingsLink to="/settings/terms" icon={FileText} label="Terms of Service" />
        <SettingsLink to="/settings/privacy" icon={Shield} label="Privacy Policy" />
        <SettingsLink to="/settings/about" icon={Info} label="About KinCare" />
      </SettingsSection>

      {/* Support */}
      <SettingsSection title="Support & Feedback">
        <SettingsLink to="/settings/help" icon={MessageSquare} label="Help & FAQ" />
        <SettingsLink to="/settings/contact" icon={MessageSquare} label="Contact Support" />
        <FeedbackItem />
      </SettingsSection>

      {/* Account */}
      <SettingsSection title="Account">
        <SettingsLink to="/pricing" icon={CreditCard} label="Plans & pricing" />
        <ExportDataItem />
        <DeleteAccountItem />
        <SettingsRow
          icon={LogOut}
          label="Sign Out"
          onClick={() => logout()}
          danger
        />
      </SettingsSection>

      {/* Footer */}
      <div className="text-center pt-2 pb-4 space-y-1">
        <div className="flex items-center justify-center gap-1.5 text-muted-foreground">
          <Heart className="w-3 h-3 text-primary" />
          <span className="text-xs">KinCare v{APP_VERSION}</span>
        </div>
        <p className="text-[10px] text-muted-foreground">
          © 2026 Every Voice Proprietary Limited (ABN 37 696 098 218)
        </p>
        <p className="text-[10px] text-muted-foreground">
          Queensland, Australia · {CONTACT.legalEmail}
        </p>
      </div>
    </div>
  );
}

function SettingsSection({ title, children }) {
  return (
    <div>
      <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2 px-1">{title}</p>
      <div className="bg-card rounded-2xl border border-border divide-y divide-border overflow-hidden">
        {children}
      </div>
    </div>
  );
}

function SettingsLink({ to, icon: IconComp, label }) {
  return (
    <Link to={to} className="flex items-center justify-between px-4 py-3.5 hover:bg-muted/50 transition-colors">
      <div className="flex items-center gap-3">
        <IconComp className="w-4 h-4 text-muted-foreground" />
        <span className="text-sm text-foreground">{label}</span>
      </div>
      <ChevronRight className="w-4 h-4 text-muted-foreground" />
    </Link>
  );
}

function SettingsRow({ icon: IconComp, label, onClick, danger }) {
  return (
    <button
      onClick={onClick}
      className={`w-full flex items-center gap-3 px-4 py-3.5 hover:bg-muted/50 transition-colors text-left ${danger ? "text-destructive" : ""}`}
    >
      <IconComp className={`w-4 h-4 ${danger ? "text-destructive" : "text-muted-foreground"}`} />
      <span className="text-sm">{label}</span>
    </button>
  );
}

function FeedbackItem() {
  const [open, setOpen] = useState(false);
  const [rating, setRating] = useState(0);
  const [message, setMessage] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async () => {
    if (rating === 0) return;
    setSaving(true);
    setError("");
    try {
      await api.entities.AppFeedback.create({
        rating,
        message,
        app_version: APP_VERSION,
        submitted_at: new Date().toISOString(),
      });
      setSubmitted(true);
    } catch (err) {
      setError(describeSaveError(err, "Your feedback could not be sent. Check your connection and try again."));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(v) => { setOpen(v); if (!v) { setRating(0); setMessage(""); setSubmitted(false); setError(""); } }}>
      <DialogTrigger asChild>
        <button className="w-full flex items-center justify-between px-4 py-3.5 hover:bg-muted/50 transition-colors">
          <div className="flex items-center gap-3">
            <Star className="w-4 h-4 text-muted-foreground" />
            <span className="text-sm text-foreground">Rate & Give Feedback</span>
          </div>
          <ChevronRight className="w-4 h-4 text-muted-foreground" />
        </button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader><DialogTitle>Your Feedback</DialogTitle></DialogHeader>
        {submitted ? (
          <div className="text-center py-6">
            <p className="text-4xl mb-3">🙏</p>
            <p className="text-base font-semibold text-foreground">Thank you!</p>
            <p className="text-sm text-muted-foreground mt-1">Your feedback helps us improve KinCare.</p>
            <Button className="mt-4" onClick={() => setOpen(false)}>Close</Button>
          </div>
        ) : (
          <div className="space-y-4 mt-2">
            <div>
              <Label className="text-xs mb-2 block">How would you rate KinCare?</Label>
              <div className="flex gap-2">
                {[1, 2, 3, 4, 5].map((n) => (
                  <button
                    key={n}
                    onClick={() => setRating(n)}
                    className={`text-2xl transition-transform ${n <= rating ? "scale-110" : "opacity-40"}`}
                    aria-label={`${n} star${n !== 1 ? "s" : ""}`}
                  >
                    ⭐
                  </button>
                ))}
              </div>
            </div>
            <div>
              <Label className="text-xs">Any other thoughts? (optional)</Label>
              <Textarea
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="What would make KinCare better for you?"
                className="min-h-[80px] mt-1"
              />
            </div>
            {error && <p role="alert" className="text-xs text-destructive">{error}</p>}
            <Button onClick={handleSubmit} disabled={rating === 0 || saving} className="w-full">
              {saving ? "Sending..." : "Submit Feedback"}
            </Button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

function ExportDataItem() {
  const [open, setOpen] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState("");

  const handleExport = async (kind = "json") => {
    setExporting(kind);
    setError("");
    try {
      const user = await api.auth.me();
      const [children, dailyLogs, medications, medicationAdministrations, appointments, incidents, courtDates, visits, caseworkerNotes, chapters, memories, thingsAboutMe, careTeamContacts, householdMembers, carerWellbeing] = await Promise.all([
        api.entities.Child.list(),
        api.entities.DailyCareLog.list("-log_date"),
        api.entities.Medication.list(),
        api.entities.MedicationAdministration.list(),
        api.entities.HealthAppointment.list(),
        api.entities.Incident.list(),
        api.entities.CourtDate.list(),
        api.entities.ContactVisit.list(),
        api.entities.CaseworkerNote.list(),
        api.entities.LifeStoryChapter.list(),
        api.entities.MemoryBoxItem.list(),
        api.entities.ThingsAboutMe.list(),
        api.entities.CareTeamContact.list(),
        api.entities.HouseholdMember.list(),
        api.entities.CarerWellbeing.list(),
      ]);
      const exportData = {
        exported_at: new Date().toISOString(),
        exported_by: user?.email,
        children, dailyLogs, medications, medicationAdministrations, appointments, incidents, courtDates, visits, caseworkerNotes, chapters, memories, thingsAboutMe, careTeamContacts, householdMembers, carerWellbeing,
      };
      const day = new Date().toISOString().slice(0, 10);
      const blob = kind === "print"
        ? new Blob([buildPrintableRecord(exportData, {
            exportedBy: user?.full_name || user?.email,
            exportedAt: new Date().toLocaleString("en-AU", { dateStyle: "long", timeStyle: "short" }),
          })], { type: "text/html" })
        : new Blob([JSON.stringify(exportData, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = kind === "print" ? `kincare-record-${day}.html` : `kincare-export-${day}.json`;
      a.click();
      URL.revokeObjectURL(url);
      setOpen(false);
    } catch (err) {
      setError(describeSaveError(err, "The export could not be prepared. Check your connection and try again."));
    } finally {
      setExporting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(v) => { setOpen(v); if (!v) setError(""); }}>
      <DialogTrigger asChild>
        <button className="w-full flex items-center justify-between px-4 py-3.5 hover:bg-muted/50 transition-colors">
          <div className="flex items-center gap-3">
            <Download className="w-4 h-4 text-muted-foreground" />
            <span className="text-sm text-foreground">Export My Data</span>
          </div>
          <ChevronRight className="w-4 h-4 text-muted-foreground" />
        </button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader><DialogTitle>Export Your Data</DialogTitle></DialogHeader>
        <div className="space-y-4 mt-2">
          <p className="text-sm text-muted-foreground">
            Download all your KinCare data (children, daily logs, medications and administrations, appointments, incidents, court dates, contact visits, caseworker notes, life story entries, care team contacts, household members and wellbeing check-ins) as a JSON file.
          </p>
          <p className="text-xs text-muted-foreground">
            This is your right under the Australian Privacy Act and GDPR. The file will download to your device and is not sent anywhere.
          </p>
          {error && <p role="alert" className="text-xs text-destructive">{error}</p>}
          <Button onClick={() => handleExport("print")} disabled={!!exporting} className="w-full">
            {exporting === "print" ? "Preparing record…" : "Download a printable record"}
          </Button>
          <p className="text-xs text-muted-foreground">
            A readable document for each child that you can open in any browser, then print or save as a PDF
            to hand to a caseworker, new carer or doctor.
          </p>
          <Button onClick={() => handleExport("json")} disabled={!!exporting} variant="outline" className="w-full">
            {exporting === "json" ? "Preparing export…" : "Download all data (JSON)"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function DeleteAccountItem() {
  const { logout } = useAuth();
  const [open, setOpen] = useState(false);
  const [confirm, setConfirm] = useState("");
  const [submitting, setSubmitting] = useState(false);
  // "" | "deleted" (account gone now) | "requested" (support will finish it)
  const [done, setDone] = useState("");
  const [error, setError] = useState("");

  const fileRequest = async () => {
    const user = await api.auth.me();
    await api.entities.AccountDeletionRequest.create({
      user_email: user?.email,
      requested_at: new Date().toISOString(),
      status: "pending",
    });
    setDone("requested");
  };

  const handleRequest = async () => {
    if (confirm !== "DELETE") return;
    setSubmitting(true);
    setError("");
    try {
      try {
        await api.auth.deleteAccount();
        setDone("deleted");
      } catch (deleteErr) {
        const failure = deletionFailure(deleteErr);
        if (failure.kind === "show") {
          setError(failure.message);
          return;
        }
        await fileRequest();
      }
    } catch (err) {
      setError(describeSaveError(err, "Your request could not be submitted. Check your connection and try again, or email us via Contact Support."));
    } finally {
      setSubmitting(false);
    }
  };

  const finish = () => {
    setOpen(false);
    if (done === "deleted") logout();
  };

  return (
    <Dialog open={open} onOpenChange={(v) => { if (!v && done === "deleted") { finish(); return; } setOpen(v); if (!v) { setConfirm(""); setDone(""); setError(""); } }}>
      <DialogTrigger asChild>
        <button className="w-full flex items-center justify-between px-4 py-3.5 hover:bg-muted/50 transition-colors">
          <div className="flex items-center gap-3">
            <Trash2 className="w-4 h-4 text-destructive" />
            <span className="text-sm text-destructive">Delete My Account</span>
          </div>
          <ChevronRight className="w-4 h-4 text-muted-foreground" />
        </button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader><DialogTitle>Delete Account</DialogTitle></DialogHeader>
        {done === "deleted" ? (
          <div className="text-center py-6 space-y-3">
            <p className="text-base font-semibold text-foreground">Account deleted</p>
            <p className="text-sm text-muted-foreground">
              Your account and all of its records have been permanently deleted, and any subscription has been cancelled.
            </p>
            <Button onClick={finish}>Close</Button>
          </div>
        ) : done === "requested" ? (
          <div className="text-center py-6 space-y-3">
            <p className="text-base font-semibold text-foreground">Request received</p>
            <p className="text-sm text-muted-foreground">
              Your account deletion request has been logged. We will permanently delete your account and all associated data within 30 days in accordance with our Privacy Policy.
            </p>
            <Button onClick={() => setOpen(false)}>Close</Button>
          </div>
        ) : (
          <div className="space-y-4 mt-2">
            <div className="bg-destructive/5 border border-destructive/20 rounded-xl p-4">
              <p className="text-sm font-medium text-destructive mb-1">This cannot be undone</p>
              <p className="text-xs text-destructive/80">
                Deleting your account will permanently remove all children's records, daily logs, medical information, court dates, life story entries, and all other data. This data cannot be recovered.
              </p>
            </div>
            <div>
              <Label className="text-xs">Type DELETE to confirm</Label>
              <Input
                className="mt-1"
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
                placeholder="DELETE"
              />
            </div>
            {error && <p role="alert" className="text-xs text-destructive">{error}</p>}
            <Button
              onClick={handleRequest}
              disabled={confirm !== "DELETE" || submitting}
              variant="destructive"
              className="w-full"
            >
              {submitting ? "Deleting…" : "Delete My Account"}
            </Button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}