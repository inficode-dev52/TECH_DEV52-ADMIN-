import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useDb, useList } from "../hooks/useDb";
import { logAction, newId, publishCourse, saveDraft, slugTaken, unpublishCourse } from "../lib/db";
import { isUrl, slugify } from "../lib/format";
import { useToast } from "../context/ToastContext";
import FormFields, { FDef, normalize, validate } from "../components/forms/FormFields";
import { Badge, ErrorState, PageHeader, Spinner, TableSkeleton } from "../components/ui/basics";
import Thumb from "../components/ui/Thumb";

const lines = (s: string) => String(s || "").split("\n").map((x) => x.trim()).filter(Boolean);
export default function CourseForm() {
  const { courseId } = useParams(); const editing = !!courseId; const nav = useNavigate(); const t = useToast();
  const { data, loading, error, retry } = useDb<any>(editing ? `courseDrafts/${courseId}` : null); const cats = useList("categories");
  const [v, setV] = useState<any>({ difficulty: "Beginner", language: "English", accessType: "free", visibility: "public", status: "draft" }); const [touched, setTouched] = useState(false); const [busy, setBusy] = useState(""); const [preview, setPreview] = useState(false);
  useEffect(() => { if (data) { setV({ ...data, _tags: (data.tags || []).join(", "), _req: (data.requirements || []).join("\n"), _out: (data.learningOutcomes || []).join("\n") }); setTouched(true); } }, [data]);
  if (editing && loading) return <TableSkeleton />; if (error) return <ErrorState message={error} onRetry={retry} />;
  const set = (k: string, x: any) => setV((p: any) => ({ ...p, [k]: x, ...(k === "title" && !touched ? { slug: slugify(x) } : {}) }));
  const F = (a: FDef[]) => <FormFields fields={a} v={v} set={(k, x) => { if (k === "slug") setTouched(true); set(k, k === "slug" ? slugify(x) : x); }} />;
  const base: FDef[] = [{ key: "title", label: "Course title", required: true }, { key: "slug", label: "Slug", required: true, hint: "Lowercase letters, numbers and hyphens. Used in the student site URL." }, { key: "description", label: "Short description", type: "textarea", required: true, hint: "Shown on course cards (student site reads this field)." }, { key: "fullDescription", label: "Full description", type: "textarea" }];
  const media: FDef[] = [{ key: "thumbnail", label: "Thumbnail", type: "image" }, { key: "banner", label: "Banner", type: "image" }, { key: "trailerUrl", label: "Trailer URL", type: "url" }];
  const meta: FDef[] = [{ key: "categoryId", label: "Category", type: "select", options: cats.rows.map((c) => [c.id, c.name]) }, { key: "instructor", label: "Instructor" }, { key: "difficulty", label: "Difficulty", type: "select", required: true, options: [["Beginner", "Beginner"], ["Intermediate", "Intermediate"], ["Advanced", "Advanced"]] }, { key: "language", label: "Language" }, { key: "duration", label: "Duration", hint: "e.g. 6 hours" }, { key: "_tags", label: "Tags", hint: "Comma separated" }, { key: "instructorBio", label: "Instructor bio", type: "textarea" }, { key: "_req", label: "Requirements", type: "textarea", hint: "One per line" }, { key: "_out", label: "Learning outcomes", type: "textarea", hint: "One per line" }];
  const access: FDef[] = [{ key: "accessType", label: "Access", type: "select", required: true, options: [["free", "Free"], ["paid", "Paid"]] }, ...(v.accessType === "paid" ? [{ key: "price", label: "Price", type: "number", min: 0 } as FDef, { key: "priceLabel", label: "Price label", hint: "Shown to students, e.g. $49. Display only; no payment is processed." } as FDef] : []), { key: "visibility", label: "Visibility", type: "select", required: true, options: [["public", "Public catalogue"], ["hidden", "Hidden (enrolled or assigned students only)"]] }, { key: "featured", label: "Featured", type: "checkbox" }, { key: "trending", label: "Trending", type: "checkbox" }];
  const seo: FDef[] = [{ key: "seoTitle", label: "SEO title" }, { key: "seoDescription", label: "SEO description", type: "textarea" }];
  const build = () => { const all = [...base, ...media, ...meta.filter((f) => !f.key.startsWith("_")), ...access, ...seo]; const o = normalize(all, v);
    return { ...v, ...o, tags: String(v._tags || "").split(",").map((x) => x.trim()).filter(Boolean), requirements: lines(v._req), learningOutcomes: lines(v._out), price: o.price ?? null, _tags: null, _req: null, _out: null, discard: null }; };
  const act = (kind: "draft" | "publish" | "unpublish") => async () => {
    setBusy(kind);
    try { const all = [...base, ...media, ...access.filter((f) => f.key !== "priceLabel")]; let bad = validate(all, v); const id = v.id || courseId || newId("courseDrafts");
      if (!bad && !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(v.slug || "")) bad = "Slug may use lowercase letters, numbers and single hyphens.";
      if (!bad && (await slugTaken(v.slug, id))) bad = "Another course already uses this slug.";
      if (!bad && kind === "publish" && !v.categoryId) bad = "Choose a category before publishing."; if (!bad && v.accessType === "paid" && !v.price && !v.priceLabel) bad = "Add a price or price label for a paid course.";
      if (bad) { t.fail(bad); return; }
      const c = JSON.parse(JSON.stringify({ ...build(), id })); Object.keys(c).forEach((k) => (c[k] === null || c[k] === "") && delete c[k]);
      if (kind === "publish") await publishCourse(c); else if (kind === "unpublish") await unpublishCourse(c); else await saveDraft(c);
      logAction(kind, `${c.title}`); t.ok(kind === "publish" ? "Published." : kind === "unpublish" ? "Unpublished and removed from the public catalogue." : "Draft saved."); setV((p: any) => ({ ...p, id, status: kind === "publish" ? "published" : kind === "unpublish" ? "draft" : p.status }));
      if (!editing) nav(`/courses/${id}`, { replace: true });
    } catch (e) { t.fail(e, kind); } finally { setBusy(""); }
  };
  const Sec = ({ title, children }: any) => <section className="card p-5 space-y-4"><h2 className="font-display font-bold">{title}</h2>{children}</section>;
  return (<>
    <PageHeader title={editing ? "Edit course" : "New course"} sub={v.status === "published" ? "Published" : "Draft"}>{editing && <Link className="btn-ghost" to="/structure">Modules & lessons</Link>}<Link className="btn-ghost" to="/courses">Back</Link></PageHeader>
    <div className="space-y-5 max-w-4xl"><Sec title="Basics">{F(base)}</Sec><Sec title="Media">{F(media)}{v.trailerUrl && !isUrl(v.trailerUrl) && <p className="text-xs text-red-600">Trailer must be a valid URL.</p>}</Sec>
      <Sec title="Details">{F(meta)}</Sec><Sec title="Access and visibility">{F(access)}</Sec><Sec title="SEO">{F(seo)}</Sec>
      {preview && <div className="card p-4 max-w-sm"><Thumb src={v.thumbnail} title={v.title || "Preview"} className="aspect-video rounded-xl" /><h3 className="font-display font-bold mt-3">{v.title || "Untitled"}</h3><p className="text-sm text-slate-500 line-clamp-3 mt-1">{v.description}</p><div className="mt-2 flex gap-1"><Badge tone={v.accessType === "paid" ? "violet" : "blue"}>{v.accessType === "paid" ? v.priceLabel || v.price || "Paid" : "Free"}</Badge><Badge>{v.difficulty}</Badge></div></div>}
      <div className="sticky bottom-0 -mx-1 py-3 px-1 flex flex-wrap gap-2 bg-slate-50/90 dark:bg-slate-950/90 backdrop-blur">
        <button className="btn-ghost" disabled={!!busy} onClick={act("draft")}>{busy === "draft" && <Spinner />} Save draft</button><button className="btn-ghost" onClick={() => setPreview(!preview)}>{preview ? "Hide preview" : "Preview card"}</button>
        <button className="btn-primary" disabled={!!busy} onClick={act("publish")}>{busy === "publish" && <Spinner />} {v.status === "published" ? "Update published" : "Publish"}</button>
        {v.status === "published" && <button className="btn-danger" disabled={!!busy} onClick={act("unpublish")}>Unpublish</button>}</div></div></>);
}
