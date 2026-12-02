import { useState, useEffect } from "react";
import { api } from "@/api/client";
import { describeSaveError } from "@/lib/save-error";
import ChildContext from "../components/ChildContext";
import NoChildYet from "../components/NoChildYet";
import LoadFailed from "../components/LoadFailed";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Scale, MapPin, MessageSquare, Plus, Clock } from "lucide-react";
import moment from "moment";
import LegalDisclaimer from "../components/LegalDisclaimer";

export default function CourtCase() {
  const [children, setChildren] = useState([]);
  const [selectedChildId, setSelectedChildId] = useState(null);
  const [courtDates, setCourtDates] = useState([]);
  const [contactVisits, setContactVisits] = useState([]);
  const [caseworkerNotes, setCaseworkerNotes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadFailed, setLoadFailed] = useState(false);
  const [tab, setTab] = useState("court");

  const loadChildren = () => {
    setLoading(true);
    setLoadFailed(false);
    return api.entities.Child.list("-created_date")
      .then((data) => {
        setChildren(data);
        if (data.length > 0) setSelectedChildId(data[0].id);
      })
      .catch(() => setLoadFailed(true))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadChildren();
  }, []);

  const loadData = async () => {
    if (!selectedChildId) return;
    try {
      const [courts, visits, notes] = await Promise.all([
        api.entities.CourtDate.filter({ child_id: selectedChildId }, "-hearing_date"),
        api.entities.ContactVisit.filter({ child_id: selectedChildId }, "-visit_date"),
        api.entities.CaseworkerNote.filter({ child_id: selectedChildId }, "-communication_date"),
      ]);
      setCourtDates(courts);
      setContactVisits(visits);
      setCaseworkerNotes(notes);
    } catch {
      setLoadFailed(true);
    }
  };

  useEffect(() => { loadData(); }, [selectedChildId]);

  // "Try again" has to re-run BOTH fetches. Court dates, contact visits and
  // caseworker notes load in an effect keyed on selectedChildId, and a retry
  // re-selects the same child, so re-running loadChildren alone would never
  // re-fetch them: the error would clear and the screen would say "No court
  // dates recorded" when in fact the fetch had failed.
  const retryLoad = async () => {
    setLoading(true);
    setLoadFailed(false);
    await Promise.all([loadChildren(), loadData()]);
    setLoading(false);
  };

  if (loading) {
    return <div className="flex items-center justify-center h-[60vh]"><div className="w-8 h-8 border-4 border-primary/20 border-t-primary rounded-full animate-spin" /></div>;
  }

  if (loadFailed) {
    return <LoadFailed onRetry={retryLoad} />;
  }

  if (children.length === 0) {
    return <NoChildYet what="court dates, contact visits and caseworker communications" />;
  }

  return (
    <div className="pb-4">
      <ChildContext children={children} selectedChildId={selectedChildId} onChildChange={setSelectedChildId} />
      <LegalDisclaimer />
      <Tabs value={tab} onValueChange={setTab} className="mt-3">
        <div className="px-4">
          <TabsList className="w-full grid grid-cols-3 h-10">
            <TabsTrigger value="court" className="text-xs gap-1"><Scale className="w-3.5 h-3.5" /> Court</TabsTrigger>
            <TabsTrigger value="visits" className="text-xs gap-1"><MapPin className="w-3.5 h-3.5" /> Contact</TabsTrigger>
            <TabsTrigger value="notes" className="text-xs gap-1"><MessageSquare className="w-3.5 h-3.5" /> Notes</TabsTrigger>
          </TabsList>
        </div>

        {/* Court Dates */}
        <TabsContent value="court" className="mt-4 px-4 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-bold text-foreground font-merriweather">Court Dates</h3>
            <AddCourtDateDialog childId={selectedChildId} onSaved={loadData} />
          </div>
          {courtDates.length === 0 ? (
            <EmptyState text="No court dates recorded." />
          ) : (
            courtDates.map((cd) => {
              const daysUntil = moment(cd.hearing_date).diff(moment(), "days");
              const isPast = daysUntil < 0;
              return (
                <div key={cd.id} className={`bg-card rounded-2xl p-4 border ${!isPast && daysUntil <= 7 ? "border-destructive/30 bg-destructive/5" : "border-border"}`}>
                  <div className="flex items-start justify-between">
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <Scale className="w-4 h-4 text-primary" />
                        <h4 className="text-sm font-semibold text-foreground">{cd.court_name}</h4>
                      </div>
                      <p className="text-xs text-muted-foreground capitalize">{cd.matter_type?.replace(/_/g, " ")}</p>
                    </div>
                    {!isPast ? (
                      <div className="text-right">
                        <p className="text-lg font-bold text-foreground">{daysUntil}</p>
                        <p className="text-[10px] text-muted-foreground">days</p>
                      </div>
                    ) : (
                      <span className="text-[10px] bg-muted text-muted-foreground px-2 py-0.5 rounded-full">Past</span>
                    )}
                  </div>
                  <div className="mt-3 flex items-center gap-4 text-xs text-muted-foreground">
                    <span className="flex items-center gap-1"><Clock className="w-3 h-3" /> {moment(cd.hearing_date).format("D MMM YYYY")} {cd.hearing_time}</span>
                    {cd.location && <span className="flex items-center gap-1"><MapPin className="w-3 h-3" /> {cd.location}</span>}
                  </div>
                  {cd.what_being_sought && <p className="text-xs text-foreground mt-2">{cd.what_being_sought}</p>}
                  {cd.outcome_notes && (
                    <div className="mt-2 p-2 bg-muted rounded-lg">
                      <p className="text-xs text-muted-foreground">Outcome: {cd.outcome_notes}</p>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </TabsContent>

        {/* Contact Visits */}
        <TabsContent value="visits" className="mt-4 px-4 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-bold text-foreground font-merriweather">Contact Visits</h3>
            <AddContactVisitDialog childId={selectedChildId} onSaved={loadData} />
          </div>
          {contactVisits.length === 0 ? (
            <EmptyState text="No contact visits recorded." />
          ) : (
            contactVisits.map((v) => (
              <div key={v.id} className="bg-card rounded-2xl p-4 border border-border">
                <div className="flex items-center gap-2 mb-2">
                  <MapPin className="w-4 h-4 text-accent" />
                  <h4 className="text-sm font-semibold text-foreground">{moment(v.visit_date).format("D MMM YYYY")}</h4>
                  {v.visit_time && <span className="text-xs text-muted-foreground">{v.visit_time}</span>}
                </div>
                {v.location && <p className="text-xs text-muted-foreground mb-2">📍 {v.location}</p>}
                {v.attendees && <p className="text-xs text-foreground mb-2">Attendees: {v.attendees}</p>}
                <div className="grid grid-cols-3 gap-2 mt-3">
                  {v.child_before && (
                    <div className="bg-muted rounded-lg p-2">
                      <p className="text-[10px] font-medium text-muted-foreground">Before</p>
                      <p className="text-xs text-foreground">{v.child_before}</p>
                    </div>
                  )}
                  {v.child_during && (
                    <div className="bg-muted rounded-lg p-2">
                      <p className="text-[10px] font-medium text-muted-foreground">During</p>
                      <p className="text-xs text-foreground">{v.child_during}</p>
                    </div>
                  )}
                  {v.child_after && (
                    <div className="bg-muted rounded-lg p-2">
                      <p className="text-[10px] font-medium text-muted-foreground">After</p>
                      <p className="text-xs text-foreground">{v.child_after}</p>
                    </div>
                  )}
                </div>
                {v.concerns && (
                  <div className="mt-2 p-2 bg-destructive/5 rounded-lg">
                    <p className="text-xs text-destructive">⚠️ {v.concerns}</p>
                  </div>
                )}
              </div>
            ))
          )}
        </TabsContent>

        {/* Caseworker Notes */}
        <TabsContent value="notes" className="mt-4 px-4 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-bold text-foreground font-merriweather">Communication Log</h3>
            <AddCaseworkerNoteDialog childId={selectedChildId} onSaved={loadData} />
          </div>
          {caseworkerNotes.length === 0 ? (
            <EmptyState text="No communications logged." />
          ) : (
            caseworkerNotes.map((note) => (
              <div key={note.id} className="bg-card rounded-2xl p-4 border border-border">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <MessageSquare className="w-4 h-4 text-primary" />
                    <span className="text-xs font-medium text-foreground capitalize">Initiated by {note.initiated_by}</span>
                  </div>
                  <span className="text-xs text-muted-foreground">{moment(note.communication_date).format("D MMM YYYY")}</span>
                </div>
                <p className="text-sm text-foreground">{note.discussion_summary}</p>
                {note.actions_agreed && (
                  <div className="mt-2 p-2 bg-primary/5 rounded-lg">
                    <p className="text-xs text-primary font-medium">Actions: {note.actions_agreed}</p>
                  </div>
                )}
              </div>
            ))
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}

function EmptyState({ text }) {
  return <div className="text-center py-8"><p className="text-sm text-muted-foreground">{text}</p></div>;
}

function AddCourtDateDialog({ childId, onSaved }) {
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [form, setForm] = useState({ court_name: "", hearing_date: "", hearing_time: "", location: "", matter_type: "care_and_protection", what_being_sought: "", legal_representatives: "" });

  const handleSave = async () => {
    if (!form.court_name || !form.hearing_date) return;
    setSaving(true);
    setError("");
    try {
      await api.entities.CourtDate.create({ child_id: childId, ...form });
      setOpen(false);
      setForm({ court_name: "", hearing_date: "", hearing_time: "", location: "", matter_type: "care_and_protection", what_being_sought: "", legal_representatives: "" });
      onSaved?.();
    } catch (e) {
      setError(describeSaveError(e));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild><Button size="sm" variant="outline" className="gap-1"><Plus className="w-3.5 h-3.5" /> Add</Button></DialogTrigger>
      <DialogContent>
        <DialogHeader><DialogTitle>Add Court Date</DialogTitle></DialogHeader>
        <div className="space-y-3 mt-2 max-h-[60vh] overflow-y-auto">
          <div><Label className="text-xs">Court Name *</Label><Input value={form.court_name} onChange={(e) => setForm((p) => ({ ...p, court_name: e.target.value }))} /></div>
          <div>
            <Label className="text-xs">Matter Type</Label>
            <Select value={form.matter_type} onValueChange={(v) => setForm((p) => ({ ...p, matter_type: v }))}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                {["care_and_protection","parenting_orders","contact_orders","variation_application","other"].map((t) => (
                  <SelectItem key={t} value={t}>{t.replace(/_/g, " ")}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div><Label className="text-xs">Date *</Label><Input type="date" value={form.hearing_date} onChange={(e) => setForm((p) => ({ ...p, hearing_date: e.target.value }))} /></div>
            <div><Label className="text-xs">Time</Label><Input type="time" value={form.hearing_time} onChange={(e) => setForm((p) => ({ ...p, hearing_time: e.target.value }))} /></div>
          </div>
          <div><Label className="text-xs">Location</Label><Input value={form.location} onChange={(e) => setForm((p) => ({ ...p, location: e.target.value }))} /></div>
          <div><Label className="text-xs">What Is Being Sought</Label><Textarea value={form.what_being_sought} onChange={(e) => setForm((p) => ({ ...p, what_being_sought: e.target.value }))} /></div>
          <div><Label className="text-xs">Legal Representatives</Label><Input value={form.legal_representatives} onChange={(e) => setForm((p) => ({ ...p, legal_representatives: e.target.value }))} /></div>
          {error && <p role="alert" className="text-xs text-destructive">{error}</p>}
          <Button onClick={handleSave} disabled={!form.court_name || !form.hearing_date || saving} className="w-full">{saving ? "Saving..." : "Add Court Date"}</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function AddContactVisitDialog({ childId, onSaved }) {
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [form, setForm] = useState({ visit_date: "", visit_time: "", location: "", attendees: "", supervisor_name: "", duration_minutes: "", child_before: "", child_during: "", child_after: "", concerns: "", notes: "" });

  const handleSave = async () => {
    if (!form.visit_date) return;
    setSaving(true);
    setError("");
    try {
      await api.entities.ContactVisit.create({ child_id: childId, ...form, duration_minutes: form.duration_minutes ? parseInt(form.duration_minutes) : undefined });
      setOpen(false);
      setForm({ visit_date: "", visit_time: "", location: "", attendees: "", supervisor_name: "", duration_minutes: "", child_before: "", child_during: "", child_after: "", concerns: "", notes: "" });
      onSaved?.();
    } catch (e) {
      setError(describeSaveError(e));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild><Button size="sm" variant="outline" className="gap-1"><Plus className="w-3.5 h-3.5" /> Log Visit</Button></DialogTrigger>
      <DialogContent>
        <DialogHeader><DialogTitle>Log Contact Visit</DialogTitle></DialogHeader>
        <div className="space-y-3 mt-2 max-h-[60vh] overflow-y-auto">
          <div className="grid grid-cols-2 gap-3">
            <div><Label className="text-xs">Date *</Label><Input type="date" value={form.visit_date} onChange={(e) => setForm((p) => ({ ...p, visit_date: e.target.value }))} /></div>
            <div><Label className="text-xs">Time</Label><Input type="time" value={form.visit_time} onChange={(e) => setForm((p) => ({ ...p, visit_time: e.target.value }))} /></div>
          </div>
          <div><Label className="text-xs">Location</Label><Input value={form.location} onChange={(e) => setForm((p) => ({ ...p, location: e.target.value }))} /></div>
          <div><Label className="text-xs">Attendees</Label><Input value={form.attendees} onChange={(e) => setForm((p) => ({ ...p, attendees: e.target.value }))} placeholder="Who attended" /></div>
          <div><Label className="text-xs">Supervisor</Label><Input value={form.supervisor_name} onChange={(e) => setForm((p) => ({ ...p, supervisor_name: e.target.value }))} /></div>
          <div><Label className="text-xs">Child Before Visit</Label><Textarea value={form.child_before} onChange={(e) => setForm((p) => ({ ...p, child_before: e.target.value }))} placeholder="How was the child before..." /></div>
          <div><Label className="text-xs">Child During Visit</Label><Textarea value={form.child_during} onChange={(e) => setForm((p) => ({ ...p, child_during: e.target.value }))} placeholder="How was the child during..." /></div>
          <div><Label className="text-xs">Child After Visit</Label><Textarea value={form.child_after} onChange={(e) => setForm((p) => ({ ...p, child_after: e.target.value }))} placeholder="How was the child after..." /></div>
          <div><Label className="text-xs">Concerns</Label><Textarea value={form.concerns} onChange={(e) => setForm((p) => ({ ...p, concerns: e.target.value }))} /></div>
          {error && <p role="alert" className="text-xs text-destructive">{error}</p>}
          <Button onClick={handleSave} disabled={!form.visit_date || saving} className="w-full">{saving ? "Saving..." : "Log Visit"}</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function AddCaseworkerNoteDialog({ childId, onSaved }) {
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [form, setForm] = useState({ communication_date: moment().format("YYYY-MM-DD"), initiated_by: "carer", discussion_summary: "", actions_agreed: "" });

  const handleSave = async () => {
    if (!form.discussion_summary) return;
    setSaving(true);
    setError("");
    try {
      await api.entities.CaseworkerNote.create({ child_id: childId, ...form });
      setOpen(false);
      setForm({ communication_date: moment().format("YYYY-MM-DD"), initiated_by: "carer", discussion_summary: "", actions_agreed: "" });
      onSaved?.();
    } catch (e) {
      setError(describeSaveError(e));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild><Button size="sm" variant="outline" className="gap-1"><Plus className="w-3.5 h-3.5" /> Log</Button></DialogTrigger>
      <DialogContent>
        <DialogHeader><DialogTitle>Log Communication</DialogTitle></DialogHeader>
        <div className="space-y-3 mt-2">
          <div className="grid grid-cols-2 gap-3">
            <div><Label className="text-xs">Date</Label><Input type="date" value={form.communication_date} onChange={(e) => setForm((p) => ({ ...p, communication_date: e.target.value }))} /></div>
            <div>
              <Label className="text-xs">Initiated By</Label>
              <Select value={form.initiated_by} onValueChange={(v) => setForm((p) => ({ ...p, initiated_by: v }))}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="carer">Carer</SelectItem>
                  <SelectItem value="caseworker">Caseworker</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <div><Label className="text-xs">Discussion Summary *</Label><Textarea value={form.discussion_summary} onChange={(e) => setForm((p) => ({ ...p, discussion_summary: e.target.value }))} className="min-h-[100px]" placeholder="What was discussed..." /></div>
          <div><Label className="text-xs">Actions Agreed</Label><Textarea value={form.actions_agreed} onChange={(e) => setForm((p) => ({ ...p, actions_agreed: e.target.value }))} placeholder="What actions were agreed on..." /></div>
          {error && <p role="alert" className="text-xs text-destructive">{error}</p>}
          <Button onClick={handleSave} disabled={!form.discussion_summary || saving} className="w-full">{saving ? "Saving..." : "Save"}</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}