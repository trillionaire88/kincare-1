import { useState } from "react";
import { api } from "@/api/client";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { PenLine, X, Check } from "lucide-react";
import moment from "moment";
import { describeSaveError } from "@/lib/saveError";

const moodOptions = [
  { value: "settled", label: "😊 Settled", color: "bg-success/10 text-success border-success/20" },
  { value: "unsettled", label: "😟 Unsettled", color: "bg-warning/10 text-warning border-warning/20" },
  { value: "good_day", label: "🌟 Good Day", color: "bg-primary/10 text-primary border-primary/20" },
  { value: "difficult_day", label: "😔 Difficult Day", color: "bg-destructive/10 text-destructive border-destructive/20" },
  { value: "crisis_moment", label: "🚨 Crisis Moment", color: "bg-destructive/10 text-destructive border-destructive/20" },
];

export default function DailyCareLogForm({ childId, onLogSaved }) {
  const [isOpen, setIsOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [form, setForm] = useState({
    overall_status: "",
    sleep_quality: "",
    sleep_hours: "",
    eating_status: "",
    school_attended: true,
    school_absence_reason: "",
    mood_description: "",
    notable_events: "",
    concerns: "",
  });

  const updateField = (field, value) => setForm((prev) => ({ ...prev, [field]: value }));

  const handleSave = async () => {
    if (!form.overall_status) return;
    setSaving(true);
    setError("");
    try {
      await api.entities.DailyCareLog.create({
        child_id: childId,
        log_date: moment().format("YYYY-MM-DD"),
        ...form,
        sleep_hours: form.sleep_hours ? parseFloat(form.sleep_hours) : undefined,
      });
      setIsOpen(false);
      setForm({
        overall_status: "", sleep_quality: "", sleep_hours: "", eating_status: "",
        school_attended: true, school_absence_reason: "", mood_description: "",
        notable_events: "", concerns: "",
      });
      onLogSaved?.();
    } catch (err) {
      setError(describeSaveError(err, "Today's log could not be saved. Check your connection and try again."));
    } finally {
      setSaving(false);
    }
  };

  if (!isOpen) {
    return (
      <div className="px-4">
        <button
          onClick={() => setIsOpen(true)}
          className="w-full bg-primary/5 hover:bg-primary/10 border-2 border-dashed border-primary/20 rounded-2xl p-5 transition-all duration-200 group"
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center group-hover:bg-primary/20 transition-colors">
              <PenLine className="w-5 h-5 text-primary" />
            </div>
            <div className="text-left">
              <p className="text-sm font-semibold text-foreground">Log Today's Care</p>
              <p className="text-xs text-muted-foreground">How is the child doing today?</p>
            </div>
          </div>
        </button>
      </div>
    );
  }

  return (
    <div className="px-4">
      <div className="bg-card rounded-2xl border border-border p-4 space-y-4 animate-fade-in">
        <div className="flex items-center justify-between">
          <h3 className="text-base font-semibold text-foreground">Daily Care Log</h3>
          <button onClick={() => setIsOpen(false)} className="p-1.5 rounded-lg hover:bg-muted">
            <X className="w-4 h-4 text-muted-foreground" />
          </button>
        </div>

        {/* How was today */}
        <div>
          <Label className="text-xs text-muted-foreground mb-2 block">How was today?</Label>
          <div className="flex flex-wrap gap-2">
            {moodOptions.map((opt) => (
              <button
                key={opt.value}
                onClick={() => updateField("overall_status", opt.value)}
                className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-all ${
                  form.overall_status === opt.value ? opt.color + " border-current" : "bg-muted text-muted-foreground border-transparent"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* Sleep */}
        <div className="grid grid-cols-2 gap-3">
          <div>
            <Label className="text-xs text-muted-foreground mb-1 block">Sleep Quality</Label>
            <Select value={form.sleep_quality} onValueChange={(v) => updateField("sleep_quality", v)}>
              <SelectTrigger className="h-9"><SelectValue placeholder="Select" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="good">Good</SelectItem>
                <SelectItem value="fair">Fair</SelectItem>
                <SelectItem value="poor">Poor</SelectItem>
                <SelectItem value="no_sleep">No sleep</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label className="text-xs text-muted-foreground mb-1 block">Hours Slept</Label>
            <input
              type="number"
              value={form.sleep_hours}
              onChange={(e) => updateField("sleep_hours", e.target.value)}
              placeholder="8"
              className="w-full h-9 px-3 rounded-md border border-input bg-background text-sm"
            />
          </div>
        </div>

        {/* Eating */}
        <div>
          <Label className="text-xs text-muted-foreground mb-1 block">Eating</Label>
          <div className="flex gap-2">
            {["good", "fair", "poor"].map((val) => (
              <button
                key={val}
                onClick={() => updateField("eating_status", val)}
                className={`px-4 py-1.5 rounded-full text-xs font-medium capitalize transition-all ${
                  form.eating_status === val
                    ? "bg-primary text-primary-foreground"
                    : "bg-muted text-muted-foreground"
                }`}
              >
                {val}
              </button>
            ))}
          </div>
        </div>

        {/* School */}
        <div className="flex items-center justify-between">
          <Label className="text-sm">Attended school today</Label>
          <Switch
            checked={form.school_attended}
            onCheckedChange={(v) => updateField("school_attended", v)}
          />
        </div>
        {!form.school_attended && (
          <Textarea
            placeholder="Reason for absence..."
            value={form.school_absence_reason}
            onChange={(e) => updateField("school_absence_reason", e.target.value)}
            className="min-h-[60px]"
          />
        )}

        {/* Mood */}
        <div>
          <Label className="text-xs text-muted-foreground mb-1 block">Mood & Emotional State</Label>
          <Textarea
            placeholder="How was their mood today..."
            value={form.mood_description}
            onChange={(e) => updateField("mood_description", e.target.value)}
            className="min-h-[60px]"
          />
        </div>

        {/* Notable events */}
        <div>
          <Label className="text-xs text-muted-foreground mb-1 block">Notable Events</Label>
          <Textarea
            placeholder="Anything worth noting..."
            value={form.notable_events}
            onChange={(e) => updateField("notable_events", e.target.value)}
            className="min-h-[60px]"
          />
        </div>

        {/* Concerns */}
        <div>
          <Label className="text-xs text-muted-foreground mb-1 block">Concerns</Label>
          <Textarea
            placeholder="Any concerns to flag..."
            value={form.concerns}
            onChange={(e) => updateField("concerns", e.target.value)}
            className="min-h-[60px]"
          />
        </div>

        {error && <p role="alert" className="text-xs text-destructive">{error}</p>}

        <Button
          onClick={handleSave}
          disabled={!form.overall_status || saving}
          className="w-full gap-2"
        >
          <Check className="w-4 h-4" />
          {saving ? "Saving..." : "Save Today's Log"}
        </Button>
      </div>
    </div>
  );
}