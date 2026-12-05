import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowDown, ArrowUp, Copy, Eye, EyeOff, Pencil, Plus, Star, Trash2, TrendingUp } from "lucide-react";
import { useList } from "../hooks/useDb";
import { deleteCourse, duplicateCourse, logAction, publishCourse, reorderCourses, setCourseFlag, unpublishCourse } from "../lib/db";
import { useToast } from "../context/ToastContext";
import DataTable from "../components/ui/DataTable";
import { Badge, Confirm, ErrorState, PageHeader, Spinner, TableSkeleton } from "../components/ui/basics";
import { fmtDate } from "../lib/format";

export default function Courses() {
  const { rows, loading, error, retry } = useList("courseDrafts"); const cats = useList("categories"); const t = useToast();
  const [status, setStatus] = useState(""); const [access, setAccess] = useState(""); const [cat, setCat] = useState(""); const [busy, setBusy] = useState(""); const [kill, setKill] = useState<any[] | null>(null);
  const sorted = [...rows].sort((a, b) => (a.order ?? 1e9) - (b.order ?? 1e9) || b.createdAt - a.createdAt);
  const view = sorted.filter((c) => (!status || c.status === status) && (!access || c.accessType === access) && (!cat || c.categoryId === cat));
  const run = async (id: string, label: string, fn: () => Promise<any>) => { setBusy(id); try { await fn(); logAction(label, id); t.ok(`${label} done.`); } catch (e) { t.fail(e, label); } finally { setBusy(""); } };
  if (loading) return <><PageHeader title="Courses" /><TableSkeleton /></>; if (error) return <ErrorState message={error} onRetry={retry} />;
  return (<>
    <PageHeader title="Courses" sub={`${rows.length} courses`}><Link to="/courses/new" className="btn-primary"><Plus size={16} /> New course</Link></PageHeader>
    <DataTable rows={view} pageSize={10} searchText={(c) => `${c.title} ${c.slug} ${c.instructor || ""} ${(c.tags || []).join(" ")}`} empty="No courses yet. Create the first one."
      filters={<><select className="input !w-auto" aria-label="Status" value={status} onChange={(e) => setStatus(e.target.value)}><option value="">All statuses</option><option value="published">Published</option><option value="draft">Draft</option></select>
        <select className="input !w-auto" aria-label="Access" value={access} onChange={(e) => setAccess(e.target.value)}><option value="">Free and paid</option><option value="free">Free</option><option value="paid">Paid</option></select>
        <select className="input !w-auto" aria-label="Category" value={cat} onChange={(e) => setCat(e.target.value)}><option value="">All categories</option>{cats.rows.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></>}
      bulk={[{ label: "Publish", run: (r) => run("bulk", "Publish", async () => { for (const c of r) await publishCourse(c); }) }, { label: "Unpublish", run: (r) => run("bulk", "Unpublish", async () => { for (const c of r) await unpublishCourse(c); }) }, { label: "Delete", danger: true, run: (r) => setKill(r) }]}
      cols={[{ key: "title", label: "Course", sort: (c) => c.title.toLowerCase(), render: (c) => <div><p className="font-medium">{c.title}</p><p className="text-xs text-slate-500">/{c.slug}</p></div> },
        { key: "status", label: "Status", sort: (c) => c.status, render: (c) => <div className="flex gap-1 flex-wrap"><Badge tone={c.status === "published" ? "green" : "amber"}>{c.status}</Badge>{c.visibility === "hidden" && <Badge tone="slate">hidden</Badge>}</div> },
        { key: "access", label: "Access", hideOnMobile: true, render: (c) => <Badge tone={c.accessType === "free" ? "blue" : "violet"}>{c.accessType === "paid" ? `Paid ${c.priceLabel || c.price || ""}` : "Free"}</Badge> },
        { key: "cat", label: "Category", hideOnMobile: true, render: (c) => cats.rows.find((x) => x.id === c.categoryId)?.name || "-" }, { key: "updated", label: "Updated", hideOnMobile: true, sort: (c) => c.updatedAt, render: (c) => fmtDate(c.updatedAt) }]}
      actions={(c) => { const i = sorted.findIndex((x) => x.id === c.id); return <>{busy === c.id && <Spinner />}
        <button className="btn-ghost !p-2" aria-label="Move up" disabled={i <= 0 || !!busy} onClick={() => run(c.id, "Reorder", () => reorderCourses(sorted, i, i - 1))}><ArrowUp size={15} /></button>
        <button className="btn-ghost !p-2" aria-label="Move down" disabled={i >= sorted.length - 1 || !!busy} onClick={() => run(c.id, "Reorder", () => reorderCourses(sorted, i, i + 1))}><ArrowDown size={15} /></button>
        <button className={`btn-ghost !p-2 ${c.featured ? "text-amber-500" : ""}`} aria-pressed={!!c.featured} aria-label="Toggle featured" title="Featured" onClick={() => run(c.id, "Featured", () => setCourseFlag(c, "featured", !c.featured))}><Star size={15} /></button>
        <button className={`btn-ghost !p-2 ${c.trending ? "text-brand" : ""}`} aria-pressed={!!c.trending} aria-label="Toggle trending" title="Trending" onClick={() => run(c.id, "Trending", () => setCourseFlag(c, "trending", !c.trending))}><TrendingUp size={15} /></button>
        {c.status === "published" ? <button className="btn-ghost !p-2" aria-label="Unpublish" title="Unpublish" onClick={() => run(c.id, "Unpublish", () => unpublishCourse(c))}><EyeOff size={15} /></button> : <button className="btn-ghost !p-2" aria-label="Publish" title="Publish" onClick={() => run(c.id, "Publish", () => publishCourse(c))}><Eye size={15} /></button>}
        <button className="btn-ghost !p-2" aria-label="Duplicate" title="Duplicate" onClick={() => run(c.id, "Duplicate", () => duplicateCourse(c))}><Copy size={15} /></button>
        <Link to={`/courses/${c.id}`} className="btn-ghost !p-2" aria-label="Edit"><Pencil size={15} /></Link>
        <button className="btn-danger !p-2" aria-label="Delete" onClick={() => setKill([c])}><Trash2 size={15} /></button></>; }} />
    <Confirm open={!!kill} title="Delete course permanently?" body={<>Deletes {kill?.length} course(s) with all modules and lessons, including published copies. Student enrollments and progress records are not removed.</>} typeToConfirm={kill && kill.length > 1 ? "DELETE" : undefined} busy={!!busy} onCancel={() => setKill(null)} onConfirm={() => run("del", "Delete", async () => { for (const c of kill!) await deleteCourse(c.id); setKill(null); })} />
  </>);
}
