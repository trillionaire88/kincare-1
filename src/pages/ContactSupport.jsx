import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { api } from "@/api/client";
import { describeSaveError } from "@/lib/saveError";

const APP_VERSION = "1.0.0";

export default function ContactSupport() {
  const [form, setForm] = useState({ name: "", email: "", message: "" });
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async () => {
    if (!form.name || !form.email || !form.message) return;
    setSubmitting(true);
    setError("");
    try {
      await api.entities.SupportRequest.create({
        ...form,
        app_version: APP_VERSION,
        submitted_at: new Date().toISOString(),
      });
      setSubmitted(true);
    } catch (err) {
      setError(describeSaveError(err, "Your message could not be sent. Check your connection and try again."));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="pb-8">
      <div className="sticky top-0 bg-card border-b border-border px-4 py-3 flex items-center gap-3 z-10">
        <Link to="/settings" className="p-1 rounded-lg hover:bg-muted">
          <ArrowLeft className="w-5 h-5 text-foreground" />
        </Link>
        <h1 className="text-base font-semibold text-foreground">Contact Support</h1>
      </div>

      <div className="px-4 py-4">
        {submitted ? (
          <div className="text-center py-12 space-y-4">
            <div className="w-14 h-14 rounded-full bg-success/10 flex items-center justify-center mx-auto">
              <Check className="w-7 h-7 text-success" />
            </div>
            <h2 className="text-lg font-semibold text-foreground">Message sent</h2>
            <p className="text-sm text-muted-foreground max-w-xs mx-auto">
              Thank you for reaching out. We'll get back to you at {form.email} as soon as we can.
            </p>
            <Link to="/settings">
              <Button variant="outline" className="mt-2">Back to Settings</Button>
            </Link>
          </div>
        ) : (
          <div className="space-y-4">
            <p className="text-sm text-muted-foreground">
              We're here to help. Describe your question or issue and we'll respond as soon as possible.
            </p>
            <div>
              <Label className="text-xs">Your Name *</Label>
              <Input
                className="mt-1"
                value={form.name}
                onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                placeholder="Full name"
              />
            </div>
            <div>
              <Label className="text-xs">Email Address *</Label>
              <Input
                className="mt-1"
                type="email"
                value={form.email}
                onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))}
                placeholder="your@email.com"
              />
            </div>
            <div>
              <Label className="text-xs">Message *</Label>
              <Textarea
                className="mt-1 min-h-[120px]"
                value={form.message}
                onChange={(e) => setForm((p) => ({ ...p, message: e.target.value }))}
                placeholder="Describe your question or issue…"
              />
            </div>
            <p className="text-[10px] text-muted-foreground">App version: {APP_VERSION}</p>
            {error && <p role="alert" className="text-xs text-destructive">{error}</p>}
            <Button
              onClick={handleSubmit}
              disabled={!form.name || !form.email || !form.message || submitting}
              className="w-full"
            >
              {submitting ? "Sending…" : "Send Message"}
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}