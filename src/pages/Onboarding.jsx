import { useState } from "react";
import { api } from "@/api/client";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Heart, BookOpen, Activity, Shield } from "lucide-react";
import { LEGAL } from "@/config/app";
import { describeSaveError } from "@/lib/saveError";

const STEPS = [
  {
    icon: Heart,
    color: "bg-primary",
    title: "Welcome to KinCare",
    body: "KinCare is a secure record-keeping and coordination app for foster carers and kinship carers. It keeps every child's most important information in one portable place — so their story travels with them.",
  },
  {
    icon: Heart,
    color: "bg-primary",
    title: "A record that belongs to the child",
    body: "Children in care often move between placements. KinCare ensures their health history, medications, court dates, and life story are never lost — no matter where they go next.",
  },
  {
    icon: Activity,
    color: "bg-success",
    title: "Daily care made easy",
    body: "Log daily wellbeing, sleep, eating, mood and school attendance in under two minutes. Track medications, appointments, and incidents. Get alerts for upcoming court dates and low medication stock.",
  },
  {
    icon: BookOpen,
    color: "bg-accent",
    title: "Preserve their story",
    body: "The Life Story section helps you capture the moments that matter — photos, milestones, cultural connections, and chapters of their life. This record belongs to the child, forever.",
  },
  {
    icon: Shield,
    color: "bg-primary",
    title: "Your information is safe",
    body: "KinCare stores your records securely and sends them over encrypted (HTTPS) connections. Your data is private and is never sold or shared with advertisers. Read our Privacy Policy in Settings › Legal.",
    disclaimer: true,
  },
];

export default function Onboarding({ onComplete }) {
  const [step, setStep] = useState(0);
  const [consent, setConsent] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const isLast = step === STEPS.length - 1;
  const current = STEPS[step];
  const Icon = current.icon;

  // "Agree & Get Started" writes the click-to-accept consent record before it
  // lets anyone in. If that write fails it must SAY so: dismissing the overlay
  // anyway would drop the carer into the app with no proof of consent stored,
  // and the overlay would simply reappear on the next load with no explanation.
  const handleComplete = async () => {
    if (!consent) return;
    setSaving(true);
    setError("");
    try {
      await api.auth.updateMe({
        onboarding_complete: true,
        terms_accepted_at: new Date().toISOString(),
        terms_version: LEGAL.termsVersion,
      });
      onComplete?.();
    } catch (err) {
      setError(
        describeSaveError(
          err,
          "We could not record that you agreed, so nothing was saved. Check your connection and try again.",
        ),
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-background z-50 flex flex-col">
      {/* Progress dots */}
      <div className="flex items-center justify-center gap-2 pt-12 pb-4">
        {STEPS.map((_, i) => (
          <div
            key={i}
            className={`rounded-full transition-all duration-300 ${
              i === step ? "w-6 h-2 bg-primary" : i < step ? "w-2 h-2 bg-primary/40" : "w-2 h-2 bg-muted"
            }`}
          />
        ))}
      </div>

      {/* Content */}
      <div className="flex-1 flex flex-col items-center justify-center px-8 text-center">
        <div className={`w-20 h-20 rounded-3xl ${current.color} flex items-center justify-center mb-8 shadow-lg`}>
          <Icon className="w-10 h-10 text-white" />
        </div>
        <h2 className="text-2xl font-bold text-foreground font-merriweather mb-4 leading-tight">{current.title}</h2>
        <p className="text-base text-muted-foreground leading-relaxed max-w-sm">{current.body}</p>
        {current.disclaimer && (
          <div className="mt-4 bg-primary/5 border border-primary/15 rounded-xl p-3 text-left max-w-sm">
            <p className="text-xs text-muted-foreground">
              <strong className="text-foreground">Health information disclaimer:</strong> Health records stored in KinCare are for organisational purposes only. Always follow advice from qualified health professionals. In an emergency, call <strong>000</strong>.
            </p>
          </div>
        )}
      </div>

      {/* Actions */}
      <div className="px-8 pb-12 space-y-3">
        {isLast && (
          <label className="flex items-start gap-3 text-left bg-card border border-border rounded-xl p-3 max-w-sm mx-auto cursor-pointer">
            <Checkbox
              checked={consent}
              onCheckedChange={(v) => setConsent(v === true)}
              aria-label="I agree to the Terms of Service and Privacy Policy"
              className="mt-0.5"
            />
            <span className="text-xs text-muted-foreground">
              I have read and agree to the{" "}
              <a href="/legal/terms" target="_blank" rel="noopener noreferrer" className="text-primary underline">Terms of Service</a>{" "}
              and{" "}
              <a href="/legal/privacy" target="_blank" rel="noopener noreferrer" className="text-primary underline">Privacy Policy</a>, and I confirm I have legal authority to manage records for any child I add.
            </span>
          </label>
        )}
        {error && (
          <p role="alert" className="text-xs text-destructive text-center max-w-sm mx-auto">{error}</p>
        )}
        <Button
          className="w-full"
          size="lg"
          disabled={(isLast && !consent) || saving}
          onClick={isLast ? handleComplete : () => setStep((s) => s + 1)}
        >
          {isLast ? (saving ? "Setting up…" : "Agree & Get Started") : "Next"}
        </Button>
        {!isLast && (
          <button
            onClick={() => setStep(STEPS.length - 1)}
            className="w-full text-sm text-muted-foreground py-2"
          >
            Skip
          </button>
        )}
      </div>
    </div>
  );
}