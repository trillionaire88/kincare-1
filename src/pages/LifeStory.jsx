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
import { BookOpen, Heart, Box, Globe, Plus } from "lucide-react";
import NoChildYet from "../components/NoChildYet";
import { describeSaveError } from "@/lib/saveError";

export default function LifeStory() {
  const [children, setChildren] = useState([]);
  const [selectedChildId, setSelectedChildId] = useState(null);
  const [child, setChild] = useState(null);
  const [chapters, setChapters] = useState([]);
  const [memories, setMemories] = useState([]);
  const [thingsAboutMe, setThingsAboutMe] = useState(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState("story");

  useEffect(() => {
    api.entities.Child.list("-created_date").then((data) => {
      setChildren(data);
      if (data.length > 0) setSelectedChildId(data[0].id);
      setLoading(false);
    });
  }, []);

  useEffect(() => {
    if (!selectedChildId) return;
    setChild(children.find((c) => c.id === selectedChildId));
    Promise.all([
      api.entities.LifeStoryChapter.filter({ child_id: selectedChildId }, "sort_order"),
      api.entities.MemoryBoxItem.filter({ child_id: selectedChildId }, "-date_of_item"),
      api.entities.ThingsAboutMe.filter({ child_id: selectedChildId }),
    ]).then(([chaps, mems, things]) => {
      setChapters(chaps);
      setMemories(mems);
      setThingsAboutMe(things?.[0] || null);
    });
  }, [selectedChildId, children]);

  const reload = async () => {
    const [chaps, mems, things] = await Promise.all([
      api.entities.LifeStoryChapter.filter({ child_id: selectedChildId }, "sort_order"),
      api.entities.MemoryBoxItem.filter({ child_id: selectedChildId }, "-date_of_item"),
      api.entities.ThingsAboutMe.filter({ child_id: selectedChildId }),
    ]);
    setChapters(chaps);
    setMemories(mems);
    setThingsAboutMe(things?.[0] || null);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-[60vh]">
        <div className="w-8 h-8 border-4 border-primary/20 border-t-primary rounded-full animate-spin" />
      </div>
    );
  }

  if (children.length === 0) {
    return <NoChildYet what="A life story" />;
  }

  return (
    <div className="pb-4">
      <ChildContext children={children} selectedChildId={selectedChildId} onChildChange={setSelectedChildId} />

      <Tabs value={tab} onValueChange={setTab} className="mt-3">
        <div className="px-4">
          <TabsList className="w-full grid grid-cols-4 h-10">
            <TabsTrigger value="story" className="text-xs gap-1"><BookOpen className="w-3.5 h-3.5" /> Story</TabsTrigger>
            <TabsTrigger value="about" className="text-xs gap-1"><Heart className="w-3.5 h-3.5" /> About Me</TabsTrigger>
            <TabsTrigger value="memory" className="text-xs gap-1"><Box className="w-3.5 h-3.5" /> Memories</TabsTrigger>
            <TabsTrigger value="culture" className="text-xs gap-1"><Globe className="w-3.5 h-3.5" /> Culture</TabsTrigger>
          </TabsList>
        </div>

        {/* Life Story Book */}
        <TabsContent value="story" className="mt-4 px-4 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-bold text-foreground font-merriweather">My Life Story</h3>
            <AddChapterDialog childId={selectedChildId} onSaved={reload} />
          </div>
          {chapters.length === 0 ? (
            <EmptyState icon={BookOpen} text="No chapters yet. Start writing this child's story." />
          ) : (
            chapters.map((ch) => (
              <div key={ch.id} className="bg-card rounded-2xl p-4 border border-border">
                <p className="text-xs text-muted-foreground mb-1 capitalize">{ch.chapter_type?.replace(/_/g, " ")}</p>
                <h4 className="text-base font-semibold text-foreground mb-2">{ch.title}</h4>
                <p className="text-sm text-foreground/80 whitespace-pre-wrap">{ch.content}</p>
                {ch.date_range && <p className="text-xs text-muted-foreground mt-2">{ch.date_range}</p>}
              </div>
            ))
          )}
        </TabsContent>

        {/* Things About Me */}
        <TabsContent value="about" className="mt-4 px-4 space-y-3">
          <h3 className="text-lg font-bold text-foreground font-merriweather">Things About Me</h3>
          <p className="text-xs text-muted-foreground">For new carers and respite carers — everything they need to connect immediately.</p>
          <ThingsAboutMeEditor childId={selectedChildId} data={thingsAboutMe} onSaved={reload} />
        </TabsContent>

        {/* Memory Box */}
        <TabsContent value="memory" className="mt-4 px-4 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-bold text-foreground font-merriweather">Memory Box</h3>
            <AddMemoryDialog childId={selectedChildId} onSaved={reload} />
          </div>
          {memories.length === 0 ? (
            <EmptyState icon={Box} text="No memories yet. Start collecting moments that matter." />
          ) : (
            <div className="grid grid-cols-2 gap-3">
              {memories.map((mem) => (
                <div key={mem.id} className="bg-card rounded-xl border border-border overflow-hidden">
                  {mem.file_url && (
                    <img src={mem.file_url} alt={mem.caption} className="w-full h-28 object-cover" />
                  )}
                  <div className="p-3">
                    <p className="text-xs font-medium text-foreground">{mem.caption}</p>
                    <p className="text-[10px] text-muted-foreground mt-1 capitalize">{mem.item_type?.replace(/_/g, " ")}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </TabsContent>

        {/* Cultural Support */}
        <TabsContent value="culture" className="mt-4 px-4 space-y-3">
          <h3 className="text-lg font-bold text-foreground font-merriweather">Cultural Connection</h3>
          {child && (
            <div className="space-y-3">
              <div className="bg-card rounded-2xl p-4 border border-border">
                <p className="text-xs text-muted-foreground mb-1">Cultural Background</p>
                <p className="text-sm font-medium text-foreground">{child.cultural_background || "Not recorded"}</p>
              </div>
              <div className="bg-card rounded-2xl p-4 border border-border">
                <p className="text-xs text-muted-foreground mb-1">Languages</p>
                <p className="text-sm font-medium text-foreground">{child.languages || "Not recorded"}</p>
              </div>
              <div className="bg-card rounded-2xl p-4 border border-border">
                <p className="text-xs text-muted-foreground mb-1">Faith Tradition</p>
                <p className="text-sm font-medium text-foreground">{child.faith_tradition || "Not recorded"}</p>
              </div>
              <div className="bg-safe rounded-xl p-4 border border-primary/10">
                <p className="text-xs font-medium text-primary mb-1">Cultural Support Plan</p>
                <p className="text-xs text-muted-foreground">
                  For Aboriginal and Torres Strait Islander children, maintaining cultural connection is a legal requirement and critical to wellbeing. 
                  Document cultural activities, community connections, and the steps being taken to support identity.
                </p>
              </div>
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}

function EmptyState({ icon: Icon, text }) {
  return (
    <div className="text-center py-8">
      <div className="w-12 h-12 rounded-xl bg-muted flex items-center justify-center mx-auto mb-3">
        <Icon className="w-5 h-5 text-muted-foreground" />
      </div>
      <p className="text-sm text-muted-foreground">{text}</p>
    </div>
  );
}

function AddChapterDialog({ childId, onSaved }) {
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [form, setForm] = useState({ chapter_type: "custom", title: "", content: "", date_range: "" });

  const handleSave = async () => {
    if (!form.title || !form.content) return;
    setSaving(true);
    setError("");
    try {
      await api.entities.LifeStoryChapter.create({ child_id: childId, ...form });
      setOpen(false);
      setForm({ chapter_type: "custom", title: "", content: "", date_range: "" });
      onSaved?.();
    } catch (err) {
      setError(describeSaveError(err, "This chapter could not be saved. Check your connection and try again."));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(v) => { setOpen(v); if (!v) setError(""); }}>
      <DialogTrigger asChild>
        <Button size="sm" variant="outline" className="gap-1"><Plus className="w-3.5 h-3.5" /> Add Chapter</Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader><DialogTitle>Add Life Story Chapter</DialogTitle></DialogHeader>
        <div className="space-y-3 mt-2">
          <div>
            <Label className="text-xs">Chapter Type</Label>
            <Select value={form.chapter_type} onValueChange={(v) => setForm((p) => ({ ...p, chapter_type: v }))}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                {["birth_story","early_years","important_people","places_lived","important_events","proud_of","good_at","loves_and_dislikes","hopes_and_dreams","carer_farewell","custom"].map((t) => (
                  <SelectItem key={t} value={t}>{t.replace(/_/g, " ")}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label className="text-xs">Title</Label>
            <Input value={form.title} onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))} />
          </div>
          <div>
            <Label className="text-xs">Content</Label>
            <Textarea value={form.content} onChange={(e) => setForm((p) => ({ ...p, content: e.target.value }))} className="min-h-[120px]" placeholder="Write this chapter of their story..." />
          </div>
          <div>
            <Label className="text-xs">Date Range</Label>
            <Input value={form.date_range} onChange={(e) => setForm((p) => ({ ...p, date_range: e.target.value }))} placeholder="e.g. 2020-2022" />
          </div>
          {error && <p role="alert" className="text-xs text-destructive">{error}</p>}
          <Button onClick={handleSave} disabled={!form.title || !form.content || saving} className="w-full">
            {saving ? "Saving..." : "Save Chapter"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function AddMemoryDialog({ childId, onSaved }) {
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [form, setForm] = useState({ item_type: "photo", caption: "", date_of_item: "", who_was_there: "" });

  const handleSave = async () => {
    if (!form.caption) return;
    setSaving(true);
    setError("");
    try {
      await api.entities.MemoryBoxItem.create({ child_id: childId, ...form });
      setOpen(false);
      setForm({ item_type: "photo", caption: "", date_of_item: "", who_was_there: "" });
      onSaved?.();
    } catch (err) {
      setError(describeSaveError(err, "This memory could not be saved. Check your connection and try again."));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(v) => { setOpen(v); if (!v) setError(""); }}>
      <DialogTrigger asChild>
        <Button size="sm" variant="outline" className="gap-1"><Plus className="w-3.5 h-3.5" /> Add Memory</Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader><DialogTitle>Add to Memory Box</DialogTitle></DialogHeader>
        <div className="space-y-3 mt-2">
          {/* Say it plainly: there is no file upload in KinCare yet, so a carer
              choosing "photo" is never left wondering where the photo went. */}
          <p className="text-[11px] text-muted-foreground bg-muted rounded-lg p-2.5">
            Attaching a photo or file is not available yet — this saves the details of the
            memory only. Keep the original photo safe on your device for now.
          </p>
          <div>
            <Label className="text-xs">Type</Label>
            <Select value={form.item_type} onValueChange={(v) => setForm((p) => ({ ...p, item_type: v }))}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                {["photo","artwork","certificate","milestone","special_occasion","other"].map((t) => (
                  <SelectItem key={t} value={t}>{t.replace(/_/g, " ")}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label className="text-xs">Caption</Label>
            <Input value={form.caption} onChange={(e) => setForm((p) => ({ ...p, caption: e.target.value }))} />
          </div>
          <div>
            <Label className="text-xs">Date</Label>
            <Input type="date" value={form.date_of_item} onChange={(e) => setForm((p) => ({ ...p, date_of_item: e.target.value }))} />
          </div>
          <div>
            <Label className="text-xs">Who Was There</Label>
            <Input value={form.who_was_there} onChange={(e) => setForm((p) => ({ ...p, who_was_there: e.target.value }))} />
          </div>
          {error && <p role="alert" className="text-xs text-destructive">{error}</p>}
          <Button onClick={handleSave} disabled={!form.caption || saving} className="w-full">
            {saving ? "Saving..." : "Add Memory"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function ThingsAboutMeEditor({ childId, data, onSaved }) {
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [form, setForm] = useState({
    loves: "", finds_hard: "", what_helps_when_upset: "", proud_of: "",
    favourite_foods: "", food_allergies: "", bedtime_routine: "", comfort_items: "",
  });

  useEffect(() => {
    if (data) {
      setForm({
        loves: data.loves || "", finds_hard: data.finds_hard || "",
        what_helps_when_upset: data.what_helps_when_upset || "", proud_of: data.proud_of || "",
        favourite_foods: data.favourite_foods || "", food_allergies: data.food_allergies || "",
        bedtime_routine: data.bedtime_routine || "", comfort_items: data.comfort_items || "",
      });
    }
  }, [data]);

  const handleSave = async () => {
    setSaving(true);
    setError("");
    try {
      if (data) {
        await api.entities.ThingsAboutMe.update(data.id, form);
      } else {
        await api.entities.ThingsAboutMe.create({ child_id: childId, ...form });
      }
      setEditing(false);
      onSaved?.();
    } catch (err) {
      setError(describeSaveError(err, "These details could not be saved. Check your connection and try again."));
    } finally {
      setSaving(false);
    }
  };

  const fields = [
    { key: "loves", label: "🌟 What I Love", icon: "🌟" },
    { key: "finds_hard", label: "😰 What I Find Hard", icon: "😰" },
    { key: "what_helps_when_upset", label: "🤗 What Helps When I'm Upset", icon: "🤗" },
    { key: "proud_of", label: "🏆 What I'm Proud Of", icon: "🏆" },
    { key: "favourite_foods", label: "🍕 My Favourite Foods", icon: "🍕" },
    { key: "food_allergies", label: "⚠️ Allergies to Watch", icon: "⚠️" },
    { key: "bedtime_routine", label: "🌙 Bedtime Routine", icon: "🌙" },
    { key: "comfort_items", label: "🧸 Comfort Items", icon: "🧸" },
  ];

  if (!editing) {
    return (
      <div className="space-y-3">
        {fields.map((f) => (
          <div key={f.key} className="bg-card rounded-xl p-3 border border-border">
            <p className="text-xs font-medium text-muted-foreground mb-1">{f.label}</p>
            <p className="text-sm text-foreground">{form[f.key] || "Not recorded yet"}</p>
          </div>
        ))}
        <Button onClick={() => setEditing(true)} variant="outline" className="w-full">Edit</Button>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {fields.map((f) => (
        <div key={f.key}>
          <Label className="text-xs">{f.label}</Label>
          <Textarea
            value={form[f.key]}
            onChange={(e) => setForm((p) => ({ ...p, [f.key]: e.target.value }))}
            className="min-h-[60px]"
            placeholder={`Tell us about ${f.label.toLowerCase().replace(/[^\w\s]/g, "").trim()}...`}
          />
        </div>
      ))}
      {error && <p role="alert" className="text-xs text-destructive">{error}</p>}
      <div className="flex gap-2">
        <Button onClick={() => { setEditing(false); setError(""); }} variant="outline" className="flex-1">Cancel</Button>
        <Button onClick={handleSave} disabled={saving} className="flex-1">{saving ? "Saving..." : "Save"}</Button>
      </div>
    </div>
  );
}