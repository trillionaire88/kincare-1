import { useState, useEffect } from "react";
import { api } from "@/api/client";
import ChildContext from "../components/ChildContext";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Pill, Calendar, AlertTriangle, Activity, Plus } from "lucide-react";
import moment from "moment";
import HealthDisclaimer from "../components/HealthDisclaimer";
import NoChildYet from "../components/NoChildYet";
import { describeSaveError } from "@/lib/saveError";

export default function Care() {
  const [children, setChildren] = useState([]);
  const [selectedChildId, setSelectedChildId] = useState(null);
  const [child, setChild] = useState(null);
  const [medications, setMedications] = useState([]);
  const [appointments, setAppointments] = useState([]);
  const [incidents, setIncidents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState("health");

  useEffect(() => {
    api.entities.Child.list("-created_date").then((data) => {
      setChildren(data);
      if (data.length > 0) setSelectedChildId(data[0].id);
      setLoading(false);
    });
  }, []);

  const loadData = async () => {
    if (!selectedChildId) return;
    const [meds, appts, incs] = await Promise.all([
      api.entities.Medication.filter({ child_id: selectedChildId }),
      api.entities.HealthAppointment.filter({ child_id: selectedChildId }, "-appointment_date"),
      api.entities.Incident.filter({ child_id: selectedChildId }, "-created_date"),
    ]);
    setMedications(meds);
    setAppointments(appts);
    setIncidents(incs);
  };

  useEffect(() => {
    setChild(children.find((c) => c.id === selectedChildId));
    loadData();
  }, [selectedChildId, children]);

  if (loading) {
    return <div className="flex items-center justify-center h-[60vh]"><div className="w-8 h-8 border-4 border-primary/20 border-t-primary rounded-full animate-spin" /></div>;
  }

  if (children.length === 0) {
    return <NoChildYet what="A health record" />;
  }

  return (
    <div className="pb-4">
      <ChildContext children={children} selectedChildId={selectedChildId} onChildChange={setSelectedChildId} />
      <HealthDisclaimer />
      <Tabs value={tab} onValueChange={setTab} className="mt-3">
        <div className="px-4">
          <TabsList className="w-full grid grid-cols-4 h-10">
            <TabsTrigger value="health" className="text-xs gap-1"><Activity className="w-3.5 h-3.5" /> Health</TabsTrigger>
            <TabsTrigger value="meds" className="text-xs gap-1"><Pill className="w-3.5 h-3.5" /> Meds</TabsTrigger>
            <TabsTrigger value="appts" className="text-xs gap-1"><Calendar className="w-3.5 h-3.5" /> Appts</TabsTrigger>
            <TabsTrigger value="incidents" className="text-xs gap-1"><AlertTriangle className="w-3.5 h-3.5" /> Incidents</TabsTrigger>
          </TabsList>
        </div>

        {/* Health Profile */}
        <TabsContent value="health" className="mt-4 px-4 space-y-3">
          <h3 className="text-lg font-bold text-foreground font-merriweather">Health Profile</h3>
          {child && (
            <div className="space-y-3">
              <InfoCard label="Blood Type" value={child.blood_type} />
              <InfoCard label="Allergies" value={child.allergies} highlight />
              <InfoCard label="Chronic Conditions" value={child.chronic_conditions} />
              <InfoCard label="Disability & Needs" value={child.disability_needs} />
              <InfoCard label="Medicare Number" value={child.medicare_number ? "••••" + child.medicare_number.slice(-4) : null} />
              <div className="bg-safe rounded-xl p-3 border border-primary/10">
                <p className="text-xs text-muted-foreground mb-1">GP</p>
                <p className="text-sm font-medium text-foreground">{child.gp_name || "Not recorded"}</p>
                <p className="text-xs text-muted-foreground">{child.gp_clinic}</p>
                {child.gp_phone && (
                  <a href={`tel:${child.gp_phone}`} className="inline-block mt-2 px-3 py-1 bg-primary text-primary-foreground text-xs rounded-lg font-medium">
                    Call GP
                  </a>
                )}
              </div>
            </div>
          )}
        </TabsContent>

        {/* Medications */}
        <TabsContent value="meds" className="mt-4 px-4 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-bold text-foreground font-merriweather">Medications</h3>
            <AddMedicationDialog childId={selectedChildId} onSaved={loadData} />
          </div>
          {medications.length === 0 ? (
            <EmptyState text="No medications recorded." />
          ) : (
            medications.map((med) => (
              <div key={med.id} className={`bg-card rounded-2xl p-4 border ${med.is_active ? "border-primary/20" : "border-border opacity-60"}`}>
                <div className="flex items-start justify-between">
                  <div>
                    <div className="flex items-center gap-2">
                      <Pill className="w-4 h-4 text-primary" />
                      <h4 className="text-sm font-semibold text-foreground">{med.name}</h4>
                      {med.is_active && <span className="text-[10px] bg-success/10 text-success px-2 py-0.5 rounded-full font-medium">Active</span>}
                    </div>
                    <p className="text-xs text-muted-foreground mt-1">{med.dose} · {med.frequency} · {med.times}</p>
                  </div>
                  {med.stock_count !== undefined && (
                    <span className={`text-xs font-medium px-2 py-1 rounded-lg ${med.stock_count < 7 ? "bg-destructive/10 text-destructive" : "bg-muted text-muted-foreground"}`}>
                      {med.stock_count} left
                    </span>
                  )}
                </div>
                {med.special_instructions && (
                  <div className="mt-2 p-2 bg-warning/10 rounded-lg">
                    <p className="text-xs text-foreground font-medium">⚠️ {med.special_instructions}</p>
                  </div>
                )}
                <p className="text-[10px] text-muted-foreground mt-2">Dr. {med.prescribing_doctor} · Since {moment(med.start_date).format("D MMM YYYY")}</p>
              </div>
            ))
          )}
        </TabsContent>

        {/* Appointments */}
        <TabsContent value="appts" className="mt-4 px-4 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-bold text-foreground font-merriweather">Appointments</h3>
            <AddAppointmentDialog childId={selectedChildId} onSaved={loadData} />
          </div>
          {appointments.length === 0 ? (
            <EmptyState text="No appointments recorded." />
          ) : (
            appointments.map((appt) => (
              <div key={appt.id} className="bg-card rounded-2xl p-4 border border-border">
                <div className="flex items-center gap-2 mb-1">
                  <Calendar className="w-4 h-4 text-primary" />
                  <h4 className="text-sm font-semibold text-foreground">{appt.provider_name}</h4>
                </div>
                <p className="text-xs text-muted-foreground">{appt.specialty} · {moment(appt.appointment_date).format("D MMM YYYY")} {appt.appointment_time}</p>
                {appt.location && <p className="text-xs text-muted-foreground mt-1">📍 {appt.location}</p>}
                {appt.purpose && <p className="text-xs text-foreground mt-2">{appt.purpose}</p>}
                {appt.outcome_notes && (
                  <div className="mt-2 p-2 bg-muted rounded-lg">
                    <p className="text-xs text-muted-foreground">Outcome: {appt.outcome_notes}</p>
                  </div>
                )}
              </div>
            ))
          )}
        </TabsContent>

        {/* Incidents */}
        <TabsContent value="incidents" className="mt-4 px-4 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-bold text-foreground font-merriweather">Incidents</h3>
            <AddIncidentDialog childId={selectedChildId} onSaved={loadData} />
          </div>
          {incidents.length === 0 ? (
            <EmptyState text="No incidents recorded." />
          ) : (
            incidents.map((inc) => {
              const severityColors = { low: "bg-muted text-muted-foreground", medium: "bg-warning/10 text-warning", high: "bg-destructive/10 text-destructive", critical: "bg-destructive text-destructive-foreground" };
              return (
                <div key={inc.id} className="bg-card rounded-2xl p-4 border border-border">
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <AlertTriangle className="w-4 h-4 text-destructive" />
                      <span className="text-sm font-semibold text-foreground capitalize">{inc.incident_type?.replace(/_/g, " ")}</span>
                    </div>
                    <span className={`text-[10px] px-2 py-0.5 rounded-full font-medium capitalize ${severityColors[inc.severity] || "bg-muted"}`}>
                      {inc.severity}
                    </span>
                  </div>
                  <p className="text-xs text-muted-foreground mb-1">{moment(inc.occurred_at).format("D MMM YYYY h:mm A")}</p>
                  <p className="text-sm text-foreground">{inc.description}</p>
                  {inc.response_taken && <p className="text-xs text-muted-foreground mt-2">Response: {inc.response_taken}</p>}
                  {inc.is_locked && <p className="text-[10px] text-muted-foreground mt-1">🔒 Record locked</p>}
                </div>
              );
            })
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}

function InfoCard({ label, value, highlight }) {
  return (
    <div className={`${highlight && value ? "bg-destructive/5 border-destructive/15" : "bg-card border-border"} rounded-xl p-3 border`}>
      <p className="text-xs text-muted-foreground mb-0.5">{label}</p>
      <p className={`text-sm font-medium ${highlight && value ? "text-destructive" : "text-foreground"}`}>{value || "Not recorded"}</p>
    </div>
  );
}

function EmptyState({ text }) {
  return <div className="text-center py-8"><p className="text-sm text-muted-foreground">{text}</p></div>;
}

function AddMedicationDialog({ childId, onSaved }) {
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [form, setForm] = useState({ name: "", dose: "", frequency: "", times: "", route: "oral", prescribing_doctor: "", start_date: "", stock_count: "", special_instructions: "", is_active: true });

  const handleSave = async () => {
    if (!form.name || !form.dose) return;
    setSaving(true);
    setError("");
    try {
      await api.entities.Medication.create({ child_id: childId, ...form, stock_count: form.stock_count ? parseInt(form.stock_count) : undefined });
      setOpen(false);
      setForm({ name: "", dose: "", frequency: "", times: "", route: "oral", prescribing_doctor: "", start_date: "", stock_count: "", special_instructions: "", is_active: true });
      onSaved?.();
    } catch (err) {
      setError(describeSaveError(err, "This medication could not be saved. Check your connection and try again."));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(v) => { setOpen(v); if (!v) setError(""); }}>
      <DialogTrigger asChild><Button size="sm" variant="outline" className="gap-1"><Plus className="w-3.5 h-3.5" /> Add</Button></DialogTrigger>
      <DialogContent>
        <DialogHeader><DialogTitle>Add Medication</DialogTitle></DialogHeader>
        <div className="space-y-3 mt-2 max-h-[60vh] overflow-y-auto">
          <div><Label className="text-xs">Medication Name *</Label><Input value={form.name} onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))} /></div>
          <div className="grid grid-cols-2 gap-3">
            <div><Label className="text-xs">Amount (as prescribed) *</Label><Input value={form.dose} onChange={(e) => setForm((p) => ({ ...p, dose: e.target.value }))} placeholder="e.g. 10mg" /></div>
            <div><Label className="text-xs">Frequency</Label><Input value={form.frequency} onChange={(e) => setForm((p) => ({ ...p, frequency: e.target.value }))} placeholder="e.g. Twice daily" /></div>
          </div>
          <div><Label className="text-xs">Times</Label><Input value={form.times} onChange={(e) => setForm((p) => ({ ...p, times: e.target.value }))} placeholder="e.g. 8am, 8pm" /></div>
          <div><Label className="text-xs">Prescribing Doctor</Label><Input value={form.prescribing_doctor} onChange={(e) => setForm((p) => ({ ...p, prescribing_doctor: e.target.value }))} /></div>
          <div className="grid grid-cols-2 gap-3">
            <div><Label className="text-xs">Start Date</Label><Input type="date" value={form.start_date} onChange={(e) => setForm((p) => ({ ...p, start_date: e.target.value }))} /></div>
            <div><Label className="text-xs">Stock (units)</Label><Input type="number" value={form.stock_count} onChange={(e) => setForm((p) => ({ ...p, stock_count: e.target.value }))} /></div>
          </div>
          <div><Label className="text-xs">Special Instructions</Label><Textarea value={form.special_instructions} onChange={(e) => setForm((p) => ({ ...p, special_instructions: e.target.value }))} placeholder="Must be given with food..." /></div>
          {error && <p role="alert" className="text-xs text-destructive">{error}</p>}
          <Button onClick={handleSave} disabled={!form.name || !form.dose || saving} className="w-full">{saving ? "Saving..." : "Add Medication"}</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function AddAppointmentDialog({ childId, onSaved }) {
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [form, setForm] = useState({ provider_name: "", specialty: "", appointment_date: "", appointment_time: "", location: "", purpose: "" });

  const handleSave = async () => {
    if (!form.provider_name || !form.appointment_date) return;
    setSaving(true);
    setError("");
    try {
      await api.entities.HealthAppointment.create({ child_id: childId, ...form });
      setOpen(false);
      setForm({ provider_name: "", specialty: "", appointment_date: "", appointment_time: "", location: "", purpose: "" });
      onSaved?.();
    } catch (err) {
      setError(describeSaveError(err, "This appointment could not be saved. Check your connection and try again."));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(v) => { setOpen(v); if (!v) setError(""); }}>
      <DialogTrigger asChild><Button size="sm" variant="outline" className="gap-1"><Plus className="w-3.5 h-3.5" /> Add</Button></DialogTrigger>
      <DialogContent>
        <DialogHeader><DialogTitle>Add Appointment</DialogTitle></DialogHeader>
        <div className="space-y-3 mt-2">
          <div><Label className="text-xs">Provider Name *</Label><Input value={form.provider_name} onChange={(e) => setForm((p) => ({ ...p, provider_name: e.target.value }))} /></div>
          <div><Label className="text-xs">Specialty</Label><Input value={form.specialty} onChange={(e) => setForm((p) => ({ ...p, specialty: e.target.value }))} placeholder="e.g. Paediatrician" /></div>
          <div className="grid grid-cols-2 gap-3">
            <div><Label className="text-xs">Date *</Label><Input type="date" value={form.appointment_date} onChange={(e) => setForm((p) => ({ ...p, appointment_date: e.target.value }))} /></div>
            <div><Label className="text-xs">Time</Label><Input type="time" value={form.appointment_time} onChange={(e) => setForm((p) => ({ ...p, appointment_time: e.target.value }))} /></div>
          </div>
          <div><Label className="text-xs">Location</Label><Input value={form.location} onChange={(e) => setForm((p) => ({ ...p, location: e.target.value }))} /></div>
          <div><Label className="text-xs">Purpose</Label><Textarea value={form.purpose} onChange={(e) => setForm((p) => ({ ...p, purpose: e.target.value }))} /></div>
          {error && <p role="alert" className="text-xs text-destructive">{error}</p>}
          <Button onClick={handleSave} disabled={!form.provider_name || !form.appointment_date || saving} className="w-full">{saving ? "Saving..." : "Add Appointment"}</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function AddIncidentDialog({ childId, onSaved }) {
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [form, setForm] = useState({ incident_type: "other", occurred_at: "", description: "", who_was_present: "", response_taken: "", who_was_notified: "", severity: "low" });

  const handleSave = async () => {
    if (!form.description || !form.occurred_at) return;
    setSaving(true);
    setError("");
    try {
      await api.entities.Incident.create({ child_id: childId, ...form });
      setOpen(false);
      setForm({ incident_type: "other", occurred_at: "", description: "", who_was_present: "", response_taken: "", who_was_notified: "", severity: "low" });
      onSaved?.();
    } catch (err) {
      setError(describeSaveError(err, "This incident could not be saved. Check your connection and try again."));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(v) => { setOpen(v); if (!v) setError(""); }}>
      <DialogTrigger asChild><Button size="sm" variant="outline" className="gap-1 text-destructive border-destructive/20"><Plus className="w-3.5 h-3.5" /> Log Incident</Button></DialogTrigger>
      <DialogContent>
        <DialogHeader><DialogTitle>Log Incident</DialogTitle></DialogHeader>
        <div className="space-y-3 mt-2 max-h-[60vh] overflow-y-auto">
          <div>
            <Label className="text-xs">Type</Label>
            <Select value={form.incident_type} onValueChange={(v) => setForm((p) => ({ ...p, incident_type: v }))}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                {["behavioural_crisis","physical_incident","self_harm","runaway","disclosure","medical_emergency","property_damage","other"].map((t) => (
                  <SelectItem key={t} value={t}>{t.replace(/_/g, " ")}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label className="text-xs">Severity</Label>
            <Select value={form.severity} onValueChange={(v) => setForm((p) => ({ ...p, severity: v }))}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="low">Low</SelectItem>
                <SelectItem value="medium">Medium</SelectItem>
                <SelectItem value="high">High</SelectItem>
                <SelectItem value="critical">Critical</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div><Label className="text-xs">When *</Label><Input type="datetime-local" value={form.occurred_at} onChange={(e) => setForm((p) => ({ ...p, occurred_at: e.target.value }))} /></div>
          <div><Label className="text-xs">What Happened *</Label><Textarea value={form.description} onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))} className="min-h-[100px]" /></div>
          <div><Label className="text-xs">Who Was Present</Label><Input value={form.who_was_present} onChange={(e) => setForm((p) => ({ ...p, who_was_present: e.target.value }))} /></div>
          <div><Label className="text-xs">Response Taken</Label><Textarea value={form.response_taken} onChange={(e) => setForm((p) => ({ ...p, response_taken: e.target.value }))} /></div>
          <div><Label className="text-xs">Who Was Notified</Label><Input value={form.who_was_notified} onChange={(e) => setForm((p) => ({ ...p, who_was_notified: e.target.value }))} /></div>
          {error && <p role="alert" className="text-xs text-destructive">{error}</p>}
          <Button onClick={handleSave} disabled={!form.description || !form.occurred_at || saving} className="w-full">{saving ? "Saving..." : "Log Incident"}</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}