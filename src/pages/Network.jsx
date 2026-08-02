import { useState, useEffect } from "react";
import { api } from "@/api/client";
import ChildContext from "../components/ChildContext";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Slider } from "@/components/ui/slider";
import { Users, Home, Heart, Shield, Phone, Mail, Plus } from "lucide-react";
import moment from "moment";
import { Link } from "react-router-dom";
import { describeSaveError } from "@/lib/saveError";

export default function Network() {
  const [children, setChildren] = useState([]);
  const [selectedChildId, setSelectedChildId] = useState(null);
  const [contacts, setContacts] = useState([]);
  const [household, setHousehold] = useState([]);
  const [wellbeing, setWellbeing] = useState([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState("team");

  useEffect(() => {
    api.entities.Child.list("-created_date").then((data) => {
      setChildren(data);
      if (data.length > 0) setSelectedChildId(data[0].id);
      setLoading(false);
    });
  }, []);

  const loadData = async () => {
    if (!selectedChildId) return;
    const [cts, hh, wb] = await Promise.all([
      api.entities.CareTeamContact.filter({ child_id: selectedChildId }),
      api.entities.HouseholdMember.list("-created_date"),
      api.entities.CarerWellbeing.list("-week_commencing", 10),
    ]);
    setContacts(cts);
    setHousehold(hh);
    setWellbeing(wb);
  };

  useEffect(() => { loadData(); }, [selectedChildId]);

  if (loading) {
    return <div className="flex items-center justify-center h-[60vh]"><div className="w-8 h-8 border-4 border-primary/20 border-t-primary rounded-full animate-spin" /></div>;
  }

  const emergencyContacts = contacts.filter((c) => c.is_emergency_contact);

  return (
    <div className="pb-4">
      <ChildContext children={children} selectedChildId={selectedChildId} onChildChange={setSelectedChildId} />

      {/* Emergency Contacts Banner */}
      {emergencyContacts.length > 0 && (
        <div className="px-4 mt-3">
          <div className="bg-destructive/5 rounded-xl p-3 border border-destructive/15">
            <div className="flex items-center gap-2 mb-2">
              <Shield className="w-4 h-4 text-destructive" />
              <span className="text-xs font-semibold text-destructive">Emergency Contacts</span>
            </div>
            <div className="space-y-2">
              {emergencyContacts.map((c) => (
                <div key={c.id} className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-foreground">{c.name}</p>
                    <p className="text-xs text-muted-foreground capitalize">{c.role?.replace(/_/g, " ")}</p>
                  </div>
                  {c.phone && (
                    <a href={`tel:${c.phone}`} className="p-2 bg-destructive text-destructive-foreground rounded-lg">
                      <Phone className="w-4 h-4" />
                    </a>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      <Tabs value={tab} onValueChange={setTab} className="mt-3">
        <div className="px-4">
          <TabsList className="w-full grid grid-cols-3 h-10">
            <TabsTrigger value="team" className="text-xs gap-1"><Users className="w-3.5 h-3.5" /> Care Team</TabsTrigger>
            <TabsTrigger value="household" className="text-xs gap-1"><Home className="w-3.5 h-3.5" /> Household</TabsTrigger>
            <TabsTrigger value="wellbeing" className="text-xs gap-1"><Heart className="w-3.5 h-3.5" /> Wellbeing</TabsTrigger>
          </TabsList>
        </div>

        {/* Care Team. Unlike Household and Wellbeing (which belong to the carer),
            every contact here is filed against a child — so with no child added
            there is nothing to file against and the Add button is not offered. */}
        <TabsContent value="team" className="mt-4 px-4 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-bold text-foreground font-merriweather">Care Team</h3>
            {selectedChildId && <AddContactDialog childId={selectedChildId} onSaved={loadData} />}
          </div>
          {!selectedChildId ? (
            <div className="text-center py-8 space-y-3">
              <p className="text-sm text-muted-foreground">
                A care team belongs to a child, so add the child first on the Home screen.
              </p>
              <Button asChild variant="outline" size="sm"><Link to="/">Go to Home</Link></Button>
            </div>
          ) : contacts.length === 0 ? (
            <EmptyState text="No care team members added yet." />
          ) : (
            <div className="space-y-2">
              {contacts.map((c) => (
                <div key={c.id} className="bg-card rounded-xl p-3 border border-border flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                    <Users className="w-4 h-4 text-primary" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-foreground">{c.name}</p>
                    <p className="text-xs text-muted-foreground capitalize">{c.role?.replace(/_/g, " ")} {c.organisation ? `· ${c.organisation}` : ""}</p>
                  </div>
                  <div className="flex gap-1">
                    {c.phone && (
                      <a href={`tel:${c.phone}`} className="p-2 bg-primary/10 text-primary rounded-lg hover:bg-primary/20 transition-colors">
                        <Phone className="w-3.5 h-3.5" />
                      </a>
                    )}
                    {c.email && (
                      <a href={`mailto:${c.email}`} className="p-2 bg-primary/10 text-primary rounded-lg hover:bg-primary/20 transition-colors">
                        <Mail className="w-3.5 h-3.5" />
                      </a>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </TabsContent>

        {/* Household */}
        <TabsContent value="household" className="mt-4 px-4 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-bold text-foreground font-merriweather">Household Members</h3>
            <AddHouseholdDialog onSaved={loadData} />
          </div>
          {household.length === 0 ? (
            <EmptyState text="No household members added." />
          ) : (
            household.map((h) => {
              const wwcExpiring = h.wwc_expiry_date && moment(h.wwc_expiry_date).diff(moment(), "days") < 60;
              return (
                <div key={h.id} className="bg-card rounded-xl p-3 border border-border">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-semibold text-foreground">{h.name}</p>
                      <p className="text-xs text-muted-foreground">{h.relationship}</p>
                    </div>
                    {h.wwc_number && (
                      <div className="text-right">
                        <p className="text-[10px] text-muted-foreground">WWC: {h.wwc_number}</p>
                        {h.wwc_expiry_date && (
                          <p className={`text-[10px] font-medium ${wwcExpiring ? "text-destructive" : "text-muted-foreground"}`}>
                            {wwcExpiring && "⚠️ "}Exp: {moment(h.wwc_expiry_date).format("D MMM YYYY")}
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </TabsContent>

        {/* Carer Wellbeing */}
        <TabsContent value="wellbeing" className="mt-4 px-4 space-y-3">
          <h3 className="text-lg font-bold text-foreground font-merriweather">Your Wellbeing</h3>
          <p className="text-xs text-muted-foreground">
            This is private. Carer wellbeing is inseparable from child wellbeing. Check in with yourself weekly.
          </p>
          <div className="bg-primary/5 border border-primary/15 rounded-xl p-3">
            <p className="text-xs text-foreground font-medium mb-1">If you're struggling, support is available.</p>
            <p className="text-xs text-muted-foreground">Lifeline (24/7): <a href="tel:131114" className="text-primary font-medium">13 11 14</a> · Beyond Blue: <a href="tel:1300224636" className="text-primary font-medium">1300 22 4636</a></p>
          </div>
          <AddWellbeingDialog onSaved={loadData} />
          {wellbeing.length === 0 ? (
            <EmptyState text="No check-ins yet. Start your first one." />
          ) : (
            wellbeing.map((w) => {
              const scoreColor = w.overall_score >= 7 ? "text-success" : w.overall_score >= 4 ? "text-warning" : "text-destructive";
              return (
                <div key={w.id} className="bg-card rounded-xl p-4 border border-border">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs text-muted-foreground">Week of {moment(w.week_commencing).format("D MMM YYYY")}</span>
                    <span className={`text-xl font-bold ${scoreColor}`}>{w.overall_score}/10</span>
                  </div>
                  <div className="flex gap-3 text-xs">
                    <span className={w.support_adequate ? "text-success" : "text-destructive"}>
                      Support: {w.support_adequate ? "✓ Adequate" : "✗ Not enough"}
                    </span>
                    <span className={w.placement_sustainable ? "text-success" : "text-destructive"}>
                      Placement: {w.placement_sustainable ? "✓ Sustainable" : "✗ At risk"}
                    </span>
                  </div>
                  {w.what_is_needed && <p className="text-xs text-foreground mt-2">{w.what_is_needed}</p>}
                </div>
              );
            })
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}

function EmptyState({ text }) {
  return <div className="text-center py-8"><p className="text-sm text-muted-foreground">{text}</p></div>;
}

function AddContactDialog({ childId, onSaved }) {
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [form, setForm] = useState({ name: "", role: "caseworker", organisation: "", phone: "", email: "", notes: "", is_emergency_contact: false });

  const handleSave = async () => {
    if (!form.name) return;
    setSaving(true);
    setError("");
    try {
      await api.entities.CareTeamContact.create({ child_id: childId, ...form });
      setOpen(false);
      setForm({ name: "", role: "caseworker", organisation: "", phone: "", email: "", notes: "", is_emergency_contact: false });
      onSaved?.();
    } catch (err) {
      setError(describeSaveError(err, "This contact could not be saved. Check your connection and try again."));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(v) => { setOpen(v); if (!v) setError(""); }}>
      <DialogTrigger asChild><Button size="sm" variant="outline" className="gap-1"><Plus className="w-3.5 h-3.5" /> Add</Button></DialogTrigger>
      <DialogContent>
        <DialogHeader><DialogTitle>Add Care Team Member</DialogTitle></DialogHeader>
        <div className="space-y-3 mt-2 max-h-[60vh] overflow-y-auto">
          <div className="bg-amber-50 border border-amber-200 rounded-lg p-2.5">
            <p className="text-[11px] text-amber-900">
              You are recording personal details about another person. Only add details you are
              authorised to hold, and let them know where practicable that their contact details
              are stored in KinCare. They can ask for access, correction or removal at any time
              via Settings › Contact Support.
            </p>
          </div>
          <div><Label className="text-xs">Name *</Label><Input value={form.name} onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))} /></div>
          <div>
            <Label className="text-xs">Role</Label>
            <Select value={form.role} onValueChange={(v) => setForm((p) => ({ ...p, role: v }))}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                {["caseworker","therapist","gp","specialist","teacher","support_worker","legal_rep","cultural_support","respite_carer","birth_family","other"].map((t) => (
                  <SelectItem key={t} value={t}>{t.replace(/_/g, " ")}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            {form.role === "legal_rep" && (
              <p className="text-[11px] text-muted-foreground mt-1.5">
                KinCare records the role your family tells it and does not determine or verify
                legal authority. Instruments such as an enduring power of attorney or guardianship
                order differ between Australian states and territories.
              </p>
            )}
          </div>
          <div><Label className="text-xs">Organisation</Label><Input value={form.organisation} onChange={(e) => setForm((p) => ({ ...p, organisation: e.target.value }))} /></div>
          <div className="grid grid-cols-2 gap-3">
            <div><Label className="text-xs">Phone</Label><Input value={form.phone} onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))} /></div>
            <div><Label className="text-xs">Email</Label><Input value={form.email} onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))} /></div>
          </div>
          <div className="flex items-center justify-between">
            <Label className="text-sm">Emergency Contact</Label>
            <Switch checked={form.is_emergency_contact} onCheckedChange={(v) => setForm((p) => ({ ...p, is_emergency_contact: v }))} />
          </div>
          {error && <p role="alert" className="text-xs text-destructive">{error}</p>}
          <Button onClick={handleSave} disabled={!form.name || saving} className="w-full">{saving ? "Saving..." : "Add Contact"}</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function AddHouseholdDialog({ onSaved }) {
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [form, setForm] = useState({ name: "", relationship: "", dob: "", wwc_number: "", wwc_expiry_date: "" });

  const handleSave = async () => {
    if (!form.name || !form.relationship) return;
    setSaving(true);
    setError("");
    try {
      await api.entities.HouseholdMember.create(form);
      setOpen(false);
      setForm({ name: "", relationship: "", dob: "", wwc_number: "", wwc_expiry_date: "" });
      onSaved?.();
    } catch (err) {
      setError(describeSaveError(err, "This household member could not be saved. Check your connection and try again."));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(v) => { setOpen(v); if (!v) setError(""); }}>
      <DialogTrigger asChild><Button size="sm" variant="outline" className="gap-1"><Plus className="w-3.5 h-3.5" /> Add</Button></DialogTrigger>
      <DialogContent>
        <DialogHeader><DialogTitle>Add Household Member</DialogTitle></DialogHeader>
        <div className="space-y-3 mt-2">
          <div className="bg-amber-50 border border-amber-200 rounded-lg p-2.5">
            <p className="text-[11px] text-amber-900">
              You are recording personal details (including date of birth and Working With
              Children Check details) about another person. Tell them their details are stored
              in KinCare; they can ask for access, correction or removal at any time via
              Settings › Contact Support.
            </p>
          </div>
          <div><Label className="text-xs">Full Name *</Label><Input value={form.name} onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))} /></div>
          <div><Label className="text-xs">Relationship *</Label><Input value={form.relationship} onChange={(e) => setForm((p) => ({ ...p, relationship: e.target.value }))} placeholder="e.g. Partner, Son, Daughter" /></div>
          <div><Label className="text-xs">Date of Birth</Label><Input type="date" value={form.dob} onChange={(e) => setForm((p) => ({ ...p, dob: e.target.value }))} /></div>
          <div><Label className="text-xs">WWC Number</Label><Input value={form.wwc_number} onChange={(e) => setForm((p) => ({ ...p, wwc_number: e.target.value }))} /></div>
          <div><Label className="text-xs">WWC Expiry Date</Label><Input type="date" value={form.wwc_expiry_date} onChange={(e) => setForm((p) => ({ ...p, wwc_expiry_date: e.target.value }))} /></div>
          {error && <p role="alert" className="text-xs text-destructive">{error}</p>}
          <Button onClick={handleSave} disabled={!form.name || !form.relationship || saving} className="w-full">{saving ? "Saving..." : "Add Member"}</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function AddWellbeingDialog({ onSaved }) {
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [form, setForm] = useState({
    week_commencing: moment().startOf("week").format("YYYY-MM-DD"),
    overall_score: 5,
    support_adequate: true,
    placement_sustainable: true,
    what_is_needed: "",
    notes: "",
  });

  const handleSave = async () => {
    setSaving(true);
    setError("");
    try {
      await api.entities.CarerWellbeing.create(form);
      setOpen(false);
      setForm({ week_commencing: moment().startOf("week").format("YYYY-MM-DD"), overall_score: 5, support_adequate: true, placement_sustainable: true, what_is_needed: "", notes: "" });
      onSaved?.();
    } catch (err) {
      setError(describeSaveError(err, "This check-in could not be saved. Check your connection and try again."));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(v) => { setOpen(v); if (!v) setError(""); }}>
      <DialogTrigger asChild>
        <Button variant="outline" className="w-full gap-2">
          <Heart className="w-4 h-4" /> Weekly Check-In
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader><DialogTitle>Weekly Wellbeing Check-In</DialogTitle></DialogHeader>
        <div className="space-y-4 mt-2">
          <p className="text-xs text-muted-foreground">This is completely private. Only you can see your wellbeing check-ins.</p>
          <div>
            <Label className="text-xs mb-2 block">How are you going overall? ({form.overall_score}/10)</Label>
            <Slider value={[form.overall_score]} onValueChange={([v]) => setForm((p) => ({ ...p, overall_score: v }))} min={1} max={10} step={1} />
            <div className="flex justify-between text-[10px] text-muted-foreground mt-1">
              <span>Struggling</span>
              <span>Coping</span>
              <span>Great</span>
            </div>
          </div>
          <div className="flex items-center justify-between">
            <Label className="text-sm">Do you have enough support?</Label>
            <Switch checked={form.support_adequate} onCheckedChange={(v) => setForm((p) => ({ ...p, support_adequate: v }))} />
          </div>
          <div className="flex items-center justify-between">
            <Label className="text-sm">Is the placement sustainable?</Label>
            <Switch checked={form.placement_sustainable} onCheckedChange={(v) => setForm((p) => ({ ...p, placement_sustainable: v }))} />
          </div>
          <div>
            <Label className="text-xs">What do you need right now?</Label>
            <Textarea value={form.what_is_needed} onChange={(e) => setForm((p) => ({ ...p, what_is_needed: e.target.value }))} placeholder="Be honest with yourself..." />
          </div>
          <div>
            <Label className="text-xs">Private notes</Label>
            <Textarea value={form.notes} onChange={(e) => setForm((p) => ({ ...p, notes: e.target.value }))} placeholder="Anything else on your mind..." />
          </div>
          {error && <p role="alert" className="text-xs text-destructive">{error}</p>}
          <Button onClick={handleSave} disabled={saving} className="w-full">{saving ? "Saving..." : "Save Check-In"}</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}