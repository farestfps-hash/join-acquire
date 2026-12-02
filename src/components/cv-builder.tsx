import { useEffect, useRef, useState, type ReactNode } from "react";
import { ArrowDown, ArrowUp, Check, Download, FileText, Loader2, Plus, ShieldCheck, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { supabase } from "@/integrations/supabase/client";
import { ACTIVITY_BULLET_LIMIT, ACTIVITY_LIMIT, AWARD_LIMIT, BULLET_EXAMPLES, CV_DRAFT_KEY, METRICS, awardText, checkImpact, cvFilename, emptyAward, emptyCV, emptyEntry, estimateLines, exampleCV, hasPlaceholders, rankText, reorder, restoreDraft, type CV, type CVEntry, type EntrySection } from "@/lib/cv";
import { deliverFile } from "@/lib/download";
import { cn } from "@/lib/utils";

function Field({ label, value, onChange, placeholder, type = "text" }: { label: string; value: string; onChange: (v: string) => void; placeholder?: string; type?: string }) {
  return <Label className="grid min-w-0 gap-2 text-sm"><span>{label}</span><Input type={type} value={value} placeholder={placeholder ?? ""} onChange={e => onChange(e.target.value)} maxLength={3000} /></Label>;
}
function Bullet({ value, onChange, onRemove, index }: { value: string; onChange: (v: string) => void; onRemove: () => void; index: number }) {
  const ref = useRef<HTMLTextAreaElement>(null); const impact = checkImpact(value);
  function insert(metric: string) {
    const field = ref.current; if (!field) return;
    const start = field.selectionStart, end = field.selectionEnd;
    const spacer = start > 0 && !/\s/.test(value.charAt(start - 1)) ? " " : "";
    const inserted = spacer + metric;
    onChange(value.slice(0, start) + inserted + value.slice(end));
    requestAnimationFrame(() => { field.focus(); field.setSelectionRange(start + inserted.length, start + inserted.length); });
  }
  return <div className="grid gap-2 border-l-2 border-border pl-3">
    <div className="flex items-center justify-between"><Label className="text-xs" htmlFor={undefined}>Achievement {index + 1}</Label><Button type="button" variant="ghost" size="icon" aria-label={`Remove achievement ${index + 1}`} title="Remove achievement" onClick={onRemove}><Trash2 className="size-3.5" /></Button></div>
    <Textarea ref={ref} aria-label={`Achievement ${index + 1}`} value={value} rows={3} maxLength={3000} placeholder={BULLET_EXAMPLES[0]} onChange={e => onChange(e.target.value)} />
    <div className="flex flex-wrap gap-1.5">{METRICS.map(metric => <Button key={metric} type="button" variant="outline" size="sm" className="h-auto whitespace-normal rounded-full px-2 py-1 text-[11px]" onClick={() => insert(metric)}>{metric}</Button>)}</div>
    <div aria-live="polite" className="grid gap-1 text-xs">
      {impact.noNumber && <p className="text-muted-foreground">Add a number: people, %, $, rank, hours/week, duration, count</p>}
      {impact.weak && <p className="text-muted-foreground">Start with a stronger action verb: Led, Built, Raised, Mentored.</p>}
      {impact.tooLong && <p className="text-destructive">Keep this achievement under 220 characters ({value.length}/220).</p>}
      {impact.strong && <p className="flex items-center gap-1 text-lime-foreground"><Check className="size-3.5" /> Strong action + measurable impact</p>}
    </div>
    <div className="flex flex-wrap items-center gap-2"><Button type="button" size="sm" variant="ghost" disabled title="Awaiting confirmation that AI request content is not stored">Improve with AI</Button><span className="text-xs text-muted-foreground">Disabled until AI request privacy is confirmed.</span></div>
  </div>;
}

const SECTION_LABELS: Record<EntrySection, string> = { education: "Education", programs: "Special Academic Programs", internships: "Internships", activities: "Extracurricular Involvements" };

export default function CVBuilder({ userId }: { userId: string }) {
  const [cv, setCV] = useState<CV>(emptyCV);
  const [ready, setReady] = useState(false);
  const [demo, setDemo] = useState(false);
  const [tab, setTab] = useState("edit");
  const [message, setMessage] = useState("");
  const [blob, setBlob] = useState<Blob | null>(null);
  const [preview, setPreview] = useState("");
  const [rendering, setRendering] = useState(true);
  const [clearDialog, setClearDialog] = useState(false);
  const [clearMode, setClearMode] = useState<"download" | "manual">("download");
  const saveEnabled = useRef(false);
  const createdAt = useRef(0);

  useEffect(() => {
    let active = true;
    async function initialize() {
      let saved: CV | null = null;
      try {
        const raw = localStorage.getItem(CV_DRAFT_KEY);
        saved = restoreDraft(raw, Date.now(), userId);
        if (!saved) localStorage.removeItem(CV_DRAFT_KEY);
        else if (raw) createdAt.current = (JSON.parse(raw) as { createdAt: number }).createdAt;
      } catch { if (active) setMessage("Device storage is unavailable. Keep this page open until you download your CV."); }
      if (saved) { if (active) { setCV(saved); setReady(true); } return; }
      const [p, h] = await Promise.all([
        supabase.from("profiles").select("full_name,high_school,gpa_unweighted,gpa_scale").eq("id", userId).maybeSingle(),
        supabase.from("olympiads_honors").select("name,year,level,placement,role,award_date").eq("user_id", userId),
      ]);
      if (!active) return;
      const initial = emptyCV(); initial.full_name = p.data?.full_name ?? "";
      if (p.data?.high_school || p.data?.gpa_unweighted) initial.education = [{ ...emptyEntry(), name: p.data.high_school ?? "", bullets: p.data.gpa_unweighted ? [`GPA: ${p.data.gpa_unweighted}/${p.data.gpa_scale ?? "4.0"}`] : [""] }];
      initial.awards = (h.data ?? []).slice(0, AWARD_LIMIT).map(a => ({ ...emptyAward(), name: [a.name, a.role || a.placement].filter(Boolean).join(": "), date: a.award_date || (a.year ? String(a.year) : ""), level: a.level === "Regional" || a.level === "National" || a.level === "International" ? a.level : "" }));
      if (p.error || h.error) setMessage("Some existing profile details could not be loaded. You can still create your CV from scratch.");
      createdAt.current = Date.now(); setCV(initial); setReady(true);
    }
    void initialize().catch(() => { if (active) { setReady(true); setMessage("Could not prefill your profile. You can still create your CV from scratch."); } });
    return () => { active = false; };
  }, [userId]);

  useEffect(() => {
    if (!ready || demo || !saveEnabled.current) return;
    try { localStorage.setItem(CV_DRAFT_KEY, JSON.stringify({ version: 1, owner: userId, createdAt: createdAt.current || Date.now(), cv })); }
    catch { setMessage("Device storage is unavailable. Keep this page open until you download your CV."); }
  }, [cv, ready, demo, userId]);

  useEffect(() => {
    if (!ready) return;
    let current = true; let url = "";
    setRendering(true); setBlob(null);
    const timer = setTimeout(() => {
      void import("@/components/cv-pdf").then(m => m.generateCV(cv)).then(file => {
        if (!current) return;
        url = URL.createObjectURL(file); setBlob(file); setPreview(url); setRendering(false);
      }).catch(() => { if (current) { setRendering(false); setMessage("PDF preview could not be generated. Please edit a field to try again."); } });
    }, 600);
    return () => { current = false; clearTimeout(timer); if (url) URL.revokeObjectURL(url); };
  }, [cv, ready]);

  function change(next: CV) { saveEnabled.current = !demo; setCV(next); }
  function field(key: "full_name" | "phone" | "email" | "linkedin_url" | "technical" | "soft", value: string) { change({ ...cv, [key]: value }); }
  function editEntry(section: EntrySection, id: string, patch: Partial<CVEntry>) { change({ ...cv, [section]: cv[section].map(e => e.id === id ? { ...e, ...patch } : e) }); }
  function clear() {
    try { localStorage.removeItem(CV_DRAFT_KEY); setMessage("Your CV has been cleared from this device."); }
    catch { setMessage("Could not clear device storage. Please clear this site's browser data."); }
    saveEnabled.current = false; createdAt.current = Date.now(); setDemo(false); setCV(emptyCV()); setClearDialog(false);
  }
  function loadExample() {
    saveEnabled.current = false; setDemo(true); setCV(exampleCV());
    setMessage("Fictional example — not saved. Your existing device draft is unchanged.");
  }
  function startBlank() { saveEnabled.current = false; setDemo(false); createdAt.current = Date.now(); setCV(emptyCV()); setMessage("Blank CV opened. Your previous draft stays on-device until you edit or clear it."); }
  const placeholders = hasPlaceholders(cv); const lines = estimateLines(cv);
  const canDownload = Boolean(blob && !rendering && cv.full_name.trim() && !placeholders);
  async function download() {
    if (!blob || !canDownload) return;
    try { await deliverFile(blob, cvFilename(cv.full_name)); setClearMode("download"); setClearDialog(true); }
    catch { setMessage("The download could not start. Please try again."); }
  }
  function section(title: string, children: ReactNode, action?: ReactNode) { return <section className="border-t border-border py-6"><div className="mb-4 flex flex-wrap items-center justify-between gap-2"><h2 className="text-lg font-bold">{title}</h2>{action}</div>{children}</section>; }
  function entrySection(key: EntrySection) {
    const rows = cv[key]; const max = key === "activities" ? ACTIVITY_LIMIT : 20;
    return section(SECTION_LABELS[key], <div className="grid gap-5">{rows.length === 0 && <p className="text-sm text-muted-foreground">No entries yet.</p>}{rows.map((entry, index) => <div key={entry.id} className="rounded-lg border border-border bg-card p-4">
      <div className="mb-4 flex items-center justify-between"><span className="text-sm font-semibold">{key === "activities" ? "Activity" : "Entry"} {index + 1}</span><div className="flex gap-1">
        {key === "activities" && <><Button type="button" variant="ghost" size="icon" aria-label={`Move activity ${index + 1} up`} title="Move up" disabled={index === 0} onClick={() => change({ ...cv, activities: reorder(rows, index, -1) })}><ArrowUp className="size-4" /></Button><Button type="button" variant="ghost" size="icon" aria-label={`Move activity ${index + 1} down`} title="Move down" disabled={index === rows.length - 1} onClick={() => change({ ...cv, activities: reorder(rows, index, 1) })}><ArrowDown className="size-4" /></Button></>}
        <Button type="button" variant="ghost" size="icon" aria-label={`Remove ${key} entry ${index + 1}`} title="Remove entry" onClick={() => change({ ...cv, [key]: rows.filter(e => e.id !== entry.id) })}><Trash2 className="size-4 text-destructive" /></Button>
      </div></div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={key === "education" ? "School" : key === "programs" ? "Program name" : "Organization"} value={entry.name} onChange={name => editEntry(key, entry.id, { name })} />
        {key === "education" ? <Field label="Location" value={entry.location} onChange={location => editEntry(key, entry.id, { location })} /> : key !== "programs" ? <Field label="Role" value={entry.role} onChange={role => editEntry(key, entry.id, { role })} /> : null}
        <Field label="Start" value={entry.start} placeholder="June 2025" onChange={start => editEntry(key, entry.id, { start })} />
        <Field label="End" value={entry.end} placeholder="June 2026 or Present" onChange={end => editEntry(key, entry.id, { end })} />
      </div>
      <div className="mt-4 grid gap-4">{entry.bullets.map((b, i) => <Bullet key={i} index={i} value={b} onChange={value => editEntry(key, entry.id, { bullets: entry.bullets.map((v, j) => i === j ? value : v) })} onRemove={() => editEntry(key, entry.id, { bullets: entry.bullets.filter((_, j) => j !== i) })} />)}</div>
      <Button type="button" className="mt-3" variant="ghost" size="sm" disabled={entry.bullets.length >= (key === "activities" ? ACTIVITY_BULLET_LIMIT : 20)} onClick={() => editEntry(key, entry.id, { bullets: [...entry.bullets, ""] })}><Plus className="mr-1 size-3.5" /> Add achievement</Button>
    </div>)}</div>, <Button type="button" variant="outline" size="sm" disabled={rows.length >= max} onClick={() => change({ ...cv, [key]: [...rows, emptyEntry()] })}><Plus className="mr-1 size-4" /> Add {key === "activities" ? `activity (${rows.length}/8)` : "entry"}</Button>);
  }

  if (!ready) return <div className="flex items-center gap-2 py-20"><Loader2 className="size-5 animate-spin" /> Opening your CV…</div>;
  return <div lang="en" translate="no">
    <div className="flex flex-wrap items-start justify-between gap-4">
      <div><div className="mb-2 flex items-center gap-2 text-sm font-semibold text-primary"><FileText className="size-4" /> Join&amp;Acquire</div><h1 className="text-3xl font-bold tracking-normal">CV Builder</h1><p className="mt-2 flex items-start gap-2 text-sm text-muted-foreground"><ShieldCheck className="mt-0.5 size-4 shrink-0" /> Your CV is stored only on this device and never on our servers.</p></div>
      <div className="flex flex-wrap gap-2"><Button variant="outline" onClick={loadExample}>Load example</Button><Button variant="outline" onClick={() => { setClearMode("manual"); setClearDialog(true); }}><Trash2 className="mr-2 size-4" /> Clear all data</Button><Button onClick={() => void download()} disabled={!canDownload}>{rendering ? <Loader2 className="mr-2 size-4 animate-spin" /> : <Download className="mr-2 size-4" />} Download PDF</Button></div>
    </div>
    {demo && <div className="mt-4 flex flex-wrap items-center gap-3 border-l-4 border-primary bg-secondary p-3 text-sm"><strong>Fictional example · never saved</strong><Button size="sm" variant="outline" onClick={startBlank}>Start my own CV</Button></div>}
    {message && <p role="status" className="mt-3 text-sm text-muted-foreground">{message}</p>}
    <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-y border-border py-3 text-sm"><span className={cn("font-medium", lines > 60 ? "text-destructive" : "text-muted-foreground")}>Page fit: approximately {lines}/60 lines · {lines > 60 ? "Likely over one page — remove the weakest items." : "Likely fits one A4 page"}</span><span className="text-xs text-muted-foreground">Final wrapping may vary.</span></div>
    {placeholders && <p role="alert" className="mt-3 text-sm font-medium text-destructive">Replace every [X] and [Y] before downloading.</p>}
    {!cv.full_name.trim() && <p className="mt-3 text-sm text-muted-foreground">Enter your full name to download.</p>}
    <Tabs value={tab} onValueChange={setTab} className="mt-4 lg:hidden"><TabsList className="w-full"><TabsTrigger className="flex-1" value="edit">Edit</TabsTrigger><TabsTrigger className="flex-1" value="preview">Preview</TabsTrigger></TabsList></Tabs>
    <div className="mt-5 grid min-w-0 gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <div className={cn("min-w-0 lg:block", tab !== "edit" && "hidden")}>
        <section className="pb-6"><h2 className="mb-4 text-lg font-bold">Header</h2><div className="grid gap-4 sm:grid-cols-2"><Field label="Full name (required)" value={cv.full_name} onChange={v => field("full_name", v)} /><Field label="Phone" type="tel" value={cv.phone} onChange={v => field("phone", v)} /><Field label="Email" type="email" value={cv.email} onChange={v => field("email", v)} /><Field label="LinkedIn URL" value={cv.linkedin_url} onChange={v => field("linkedin_url", v)} /></div></section>
        {entrySection("education")}
        {section("Test Scores", <div className="grid gap-3">{cv.tests.map((t, i) => <div key={t.id} className="grid gap-3 rounded-lg border border-border bg-card p-4 sm:grid-cols-3"><Field label="Test label" value={t.label} placeholder="IELTS, SAT, AP" onChange={label => change({ ...cv, tests: cv.tests.map(v => v.id === t.id ? { ...v, label } : v) })} /><Field label="Score" value={t.score} onChange={score => change({ ...cv, tests: cv.tests.map(v => v.id === t.id ? { ...v, score } : v) })} /><Field label="Date" value={t.date} onChange={date => change({ ...cv, tests: cv.tests.map(v => v.id === t.id ? { ...v, date } : v) })} /><Button variant="ghost" size="icon" aria-label={`Remove test ${i + 1}`} title="Remove test" onClick={() => change({ ...cv, tests: cv.tests.filter(v => v.id !== t.id) })}><Trash2 className="size-4 text-destructive" /></Button></div>)}</div>, <Button variant="outline" size="sm" disabled={cv.tests.length >= 30} onClick={() => change({ ...cv, tests: [...cv.tests, { id: crypto.randomUUID(), label: "", score: "", date: "" }] })}><Plus className="mr-1 size-4" /> Add test</Button>)}
        {entrySection("programs")}{entrySection("internships")}{entrySection("activities")}
        {section("Awards/Honors", <div className="grid gap-4">{cv.awards.map((a, i) => {
          const update = (patch: Partial<typeof a>) => change({ ...cv, awards: cv.awards.map(v => v.id === a.id ? { ...v, ...patch } : v) });
          const rank = rankText(a.rank, a.out_of); const invalidRank = Boolean((a.rank || a.out_of) && !rank);
          return <div key={a.id} className="rounded-lg border border-border bg-card p-4"><div className="mb-3 flex items-center justify-between"><strong className="text-sm">Award {i + 1}</strong><div className="flex"><Button variant="ghost" size="icon" aria-label={`Move award ${i + 1} up`} title="Move up" disabled={i === 0} onClick={() => change({ ...cv, awards: reorder(cv.awards, i, -1) })}><ArrowUp className="size-4" /></Button><Button variant="ghost" size="icon" aria-label={`Move award ${i + 1} down`} title="Move down" disabled={i === cv.awards.length - 1} onClick={() => change({ ...cv, awards: reorder(cv.awards, i, 1) })}><ArrowDown className="size-4" /></Button><Button variant="ghost" size="icon" aria-label={`Remove award ${i + 1}`} title="Remove award" onClick={() => change({ ...cv, awards: cv.awards.filter(v => v.id !== a.id) })}><Trash2 className="size-4 text-destructive" /></Button></div></div><div className="grid gap-4 sm:grid-cols-2"><Field label="Award name" value={a.name} onChange={name => update({ name })} /><Field label="Date" value={a.date} onChange={date => update({ date })} /><Label className="grid gap-2"><span>Level</span><Select value={a.level || "none"} onValueChange={value => update({ level: value === "Regional" || value === "National" || value === "International" ? value : "" })}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="none">Not specified</SelectItem>{["Regional", "National", "International"].map(l => <SelectItem key={l} value={l}>{l}</SelectItem>)}</SelectContent></Select></Label><Field label="Rank" type="number" value={a.rank} onChange={rank => update({ rank })} /><Field label="Out of participants" type="number" value={a.out_of} onChange={out_of => update({ out_of })} /><Field label="Override award text (optional)" value={a.override} onChange={override => update({ override })} /></div>{invalidRank && <p className="mt-2 text-xs text-destructive">Enter whole numbers: rank must be at least 1 and no greater than the participant count.</p>}<p className="mt-3 text-sm text-muted-foreground">{awardText(a)}{a.level ? ` - ${a.level}` : ""}</p></div>;
        })}</div>, <Button variant="outline" size="sm" disabled={cv.awards.length >= AWARD_LIMIT} onClick={() => change({ ...cv, awards: [...cv.awards, emptyAward()] })}><Plus className="mr-1 size-4" /> Add award ({cv.awards.length}/10)</Button>)}
        {section("Skills", <div className="grid gap-4"><Field label="Technical skills (comma-separated)" value={cv.technical} onChange={v => field("technical", v)} /><Field label="Soft skills (comma-separated)" value={cv.soft} onChange={v => field("soft", v)} /></div>)}
      </div>
      <aside className={cn("min-w-0 lg:block", tab !== "preview" && "hidden")}><div className="lg:sticky lg:top-20"><div className="mb-3 flex items-center justify-between"><h2 className="text-lg font-bold">PDF Preview</h2><span className="text-xs text-muted-foreground">A4 · Tinos · 10 pt</span></div><div className="relative aspect-[210/297] w-full overflow-hidden border border-border bg-muted">{preview && <iframe src={`${preview}#toolbar=0&navpanes=0`} title="CV PDF preview" className="h-full w-full border-0" />}{rendering && <div className="absolute inset-0 flex items-center justify-center gap-2 bg-background/90 text-sm"><Loader2 className="size-5 animate-spin" /> Preparing PDF…</div>}</div><Button className="mt-3 w-full" disabled={!canDownload} onClick={() => void download()}><Download className="mr-2 size-4" /> Download PDF</Button></div></aside>
    </div>
    <AlertDialog open={clearDialog} onOpenChange={setClearDialog}><AlertDialogContent><AlertDialogHeader><AlertDialogTitle>{clearMode === "download" ? "Clear your CV from this device now?" : "Clear all CV data from this device?"}</AlertDialogTitle><AlertDialogDescription>{clearMode === "download" ? "Your PDF is ready. Clearing removes the device draft and resets the form; it does not delete your downloaded file." : "This removes your saved CV draft and resets the form. Your existing portfolio is not changed."}</AlertDialogDescription></AlertDialogHeader><AlertDialogFooter><AlertDialogCancel>Keep editing</AlertDialogCancel><AlertDialogAction onClick={clear}>Clear and finish</AlertDialogAction></AlertDialogFooter></AlertDialogContent></AlertDialog>
  </div>;
}