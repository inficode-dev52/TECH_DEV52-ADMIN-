import { useEffect, useState } from "react";
import { ArrowDown, ArrowUp, Star, TrendingUp } from "lucide-react";
import SingleForm from "../components/forms/SingleForm";
import ModalCrud from "../components/forms/ModalCrud";
import { useDb, useList } from "../hooks/useDb";
import { setCourseFlag, write } from "../lib/db";
import { useToast } from "../context/ToastContext";
import DataTable from "../components/ui/DataTable";
import { Badge, PageHeader, Spinner, TableSkeleton } from "../components/ui/basics";

const KEYS: [string, string][] = [["hero", "Hero"], ["marquee", "Scrolling typography"], ["stats", "Platform statistics"], ["featured", "Featured courses"], ["new", "New courses"], ["trending", "Trending courses"], ["free", "Free courses"], ["categories", "Categories"], ["why", "Why TECH_DEV52"], ["process", "Learning process"], ["testimonials", "Testimonials"], ["announcements", "Announcements"], ["social", "Instagram community"]];
function Sections() {
  const { data, loading } = useDb<any>("homepage/sections"); const [list, setList] = useState<{ key: string; visible: boolean }[]>([]); const [busy, setBusy] = useState(false); const t = useToast();
  useEffect(() => { if (loading) return; const saved = data || {}; setList(KEYS.map(([k]) => ({ key: k, visible: saved[k]?.visible !== false, o: saved[k]?.order ?? 999 } as any)).sort((a: any, b: any) => a.o - b.o)); }, [data, loading]);
  if (loading) return <TableSkeleton rows={4} />;
  const move = (i: number, j: number) => { const a = [...list]; const [m] = a.splice(i, 1); a.splice(j, 0, m); setList(a); };
  const save = async () => { setBusy(true); try { await write("homepage/sections", Object.fromEntries(list.map((s, i) => [s.key, { visible: s.visible, order: i }]))); t.ok("Section layout saved."); } catch (e) { t.fail(e, "sections"); } finally { setBusy(false); } };
  return <div className="card p-5 max-w-xl"><h2 className="font-display font-bold">Section order and visibility</h2><p className="text-xs text-slate-500 mt-1">Saved to /homepage/sections. The student site applies this once its homepage reads it.</p>
    <ul className="mt-3 divide-y divide-slate-100 dark:divide-slate-800">{list.map((s, i) => <li key={s.key} className="flex items-center gap-2 py-2"><label className="flex items-center gap-2 flex-1 text-sm"><input type="checkbox" className="h-5 w-5" checked={s.visible} onChange={(e) => setList(list.map((x) => (x.key === s.key ? { ...x, visible: e.target.checked } : x)))} />{KEYS.find(([k]) => k === s.key)![1]}</label>
      <button className="btn-ghost !p-2" aria-label="Move up" disabled={!i} onClick={() => move(i, i - 1)}><ArrowUp size={14} /></button><button className="btn-ghost !p-2" aria-label="Move down" disabled={i === list.length - 1} onClick={() => move(i, i + 1)}><ArrowDown size={14} /></button></li>)}</ul>
    <button className="btn-primary mt-4" disabled={busy} onClick={save}>{busy && <Spinner />} Save layout</button></div>;
}
function Highlights() {
  const { rows, loading } = useList("courseDrafts"); const t = useToast(); const [busy, setBusy] = useState("");
  if (loading) return <TableSkeleton rows={4} />;
  const flip = async (c: any, k: "featured" | "trending") => { setBusy(c.id + k); try { await setCourseFlag(c, k, !c[k]); } catch (e) { t.fail(e, "flag"); } finally { setBusy(""); } };
  return <div><p className="text-sm text-slate-500 mb-3">Featured and popular (trending) courses are chosen here. Latest courses are the newest published ones, automatically.</p>
    <DataTable rows={rows.filter((c) => c.status === "published")} searchText={(c) => c.title} empty="Publish a course to feature it" cols={[{ key: "t", label: "Course", sort: (c) => c.title, render: (c) => c.title },
      { key: "f", label: "Featured", render: (c) => <button className={`btn-ghost !py-1.5 ${c.featured ? "text-amber-500" : ""}`} aria-pressed={!!c.featured} disabled={busy === c.id + "featured"} onClick={() => flip(c, "featured")}><Star size={14} /> {c.featured ? "Featured" : "Feature"}</button> },
      { key: "p", label: "Popular", render: (c) => <button className={`btn-ghost !py-1.5 ${c.trending ? "text-brand" : ""}`} aria-pressed={!!c.trending} disabled={busy === c.id + "trending"} onClick={() => flip(c, "trending")}><TrendingUp size={14} /> {c.trending ? "Popular" : "Mark popular"}</button> }]} /></div>;
}
export default function Homepage() {
  const [tab, setTab] = useState("hero"); const tabs: [string, string][] = [["hero", "Hero"], ["strip", "Announcement strip"], ["promo", "Promotion"], ["slides", "Slideshow"], ["courses", "Featured courses"], ["sections", "Sections"], ["about", "About page"]];
  return (<><PageHeader title="Homepage builder" sub="Changes save to Firebase and appear on the student site where it reads that content." />
    <div className="flex gap-1 overflow-x-auto mb-5 border-b border-slate-200 dark:border-slate-800" role="tablist">{tabs.map(([k, l]) => <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)} className={`px-4 py-2.5 text-sm whitespace-nowrap border-b-2 -mb-px ${tab === k ? "border-brand text-brand font-medium" : "border-transparent text-slate-500"}`}>{l}</button>)}</div>
    <div className="max-w-3xl">
      {tab === "hero" && <SingleForm path="homepage/hero" title="Hero" note="Heading, subtitle and button labels are used by the student site today. URLs and images are stored for its next update." fields={[{ key: "heading", label: "Heading", hint: "Default: LEARN. BUILD. CREATE." }, { key: "subtitle", label: "Subtitle", type: "textarea" }, { key: "cta1", label: "Primary button label" }, { key: "cta1Url", label: "Primary button URL", type: "url" }, { key: "cta2", label: "Secondary button label" }, { key: "cta2Url", label: "Secondary button URL", type: "url" }, { key: "backgroundImage", label: "Background image", type: "image" }, { key: "heroImage", label: "Hero image", type: "image" }]} />}
      {tab === "strip" && <SingleForm path="homepage/banner" title="Announcement strip" note="Shown above every public page. Clear the text to hide it." fields={[{ key: "text", label: "Text" }, { key: "link", label: "Link URL", type: "url" }]} />}
      {tab === "promo" && <SingleForm path="homepage/promo" title="Promotional content" fields={[{ key: "title", label: "Title" }, { key: "body", label: "Text", type: "textarea" }, { key: "image", label: "Banner image", type: "image" }, { key: "url", label: "Target URL", type: "url" }, { key: "enabled", label: "Enabled", type: "checkbox" }]} />}
      {tab === "slides" && <ModalCrud embedded path="homepage/sliders" title="Slideshow" noun="Slide" defaultSort={{ key: "order", dir: "asc" }} defaults={{ order: 0, visible: true }} fields={[{ key: "title", label: "Title", required: true }, { key: "image", label: "Image", type: "image", required: true }, { key: "link", label: "Link URL", type: "url" }, { key: "order", label: "Order", type: "number" }, { key: "visible", label: "Visible", type: "checkbox" }]}
        cols={[{ key: "title", label: "Slide", sort: (s) => s.title, render: (s) => <div className="flex items-center gap-3"><img src={s.image} alt="" className="h-10 w-16 rounded object-cover" loading="lazy" /><span>{s.title}</span></div> }, { key: "order", label: "Order", sort: (s) => s.order ?? 0, render: (s) => s.order ?? 0 }, { key: "v", label: "Status", render: (s) => <Badge tone={s.visible === false ? "amber" : "green"}>{s.visible === false ? "hidden" : "visible"}</Badge> }]} />}
      {tab === "courses" && <Highlights />}{tab === "sections" && <Sections />}
      {tab === "about" && <SingleForm path="homepage" title="About Us page" fields={[{ key: "about", label: "About text", type: "textarea" }]} />}
    </div></>);
}
