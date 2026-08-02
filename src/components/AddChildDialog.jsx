import { useState } from "react";
import { Link } from "react-router-dom";
import { api } from "@/api/client";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus, Sparkles } from "lucide-react";
import { useEntitlements } from "@/lib/useEntitlements";
import { describeSaveError } from "@/lib/saveError";

export default function AddChildDialog({ onChildAdded, childCount = 0 }) {
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const { canAddChild, plan } = useEntitlements();
  const allowed = canAddChild(childCount);
  const [form, setForm] = useState({
    first_name: "", last_name: "", preferred_name: "", dob: "",
    placement_start_date: "", placement_type: "long_term", status: "active",
  });

  const updateField = (field, value) => setForm((prev) => ({ ...prev, [field]: value }));

  const handleSave = async () => {
    if (!form.first_name || !form.last_name || !form.dob) return;
    setSaving(true);
    setError("");
    try {
      await api.entities.Child.create(form);
      setOpen(false);
      setForm({ first_name: "", last_name: "", preferred_name: "", dob: "", placement_start_date: "", placement_type: "long_term", status: "active" });
      onChildAdded?.();
    } catch (err) {
      setError(describeSaveError(err, "This child could not be added. Check your connection and try again."));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(v) => { setOpen(v); if (!v) setError(""); }}>
      <DialogTrigger asChild>
        <Button size="sm" className="gap-1.5">
          <Plus className="w-4 h-4" /> Add Child
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>{allowed ? "Add a Child to Your Care" : "Upgrade to add more children"}</DialogTitle>
        </DialogHeader>

        {!allowed ? (
          <div className="space-y-4 mt-2">
            <div className="flex items-start gap-3 rounded-xl bg-primary/5 border border-primary/15 p-4">
              <Sparkles className="w-5 h-5 text-primary shrink-0 mt-0.5" />
              <p className="text-sm text-foreground">
                Your {plan.name} plan supports one child. Upgrade to Pro to keep records for
                an unlimited number of children in your care.
              </p>
            </div>
            <Button asChild className="w-full">
              <Link to="/pricing" onClick={() => setOpen(false)}>See plans</Link>
            </Button>
          </div>
        ) : (
        <div className="space-y-4 mt-2">
          <div className="bg-amber-50 border border-amber-200 rounded-xl p-3">
            <p className="text-[11px] text-amber-900">
              <strong>Important:</strong> Only add a child if you have legal authority as their carer or guardian to manage their records. All information is stored securely and privately.
            </p>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label className="text-xs">First Name *</Label>
              <Input value={form.first_name} onChange={(e) => updateField("first_name", e.target.value)} />
            </div>
            <div>
              <Label className="text-xs">Last Name *</Label>
              <Input value={form.last_name} onChange={(e) => updateField("last_name", e.target.value)} />
            </div>
          </div>
          <div>
            <Label className="text-xs">Preferred Name</Label>
            <Input value={form.preferred_name} onChange={(e) => updateField("preferred_name", e.target.value)} placeholder="What do they like to be called?" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label className="text-xs">Date of Birth *</Label>
              <Input type="date" value={form.dob} onChange={(e) => updateField("dob", e.target.value)} />
            </div>
            <div>
              <Label className="text-xs">Placement Start</Label>
              <Input type="date" value={form.placement_start_date} onChange={(e) => updateField("placement_start_date", e.target.value)} />
            </div>
          </div>
          <div>
            <Label className="text-xs">Placement Type</Label>
            <Select value={form.placement_type} onValueChange={(v) => updateField("placement_type", v)}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="emergency">Emergency</SelectItem>
                <SelectItem value="short_term">Short Term</SelectItem>
                <SelectItem value="long_term">Long Term</SelectItem>
                <SelectItem value="permanent">Permanent</SelectItem>
                <SelectItem value="respite">Respite</SelectItem>
              </SelectContent>
            </Select>
          </div>
          {error && <p role="alert" className="text-xs text-destructive">{error}</p>}
          <Button onClick={handleSave} disabled={!form.first_name || !form.last_name || !form.dob || saving} className="w-full">
            {saving ? "Adding..." : "Add Child"}
          </Button>
        </div>
        )}
      </DialogContent>
    </Dialog>
  );
}