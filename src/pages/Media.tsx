import { useRef, useState } from "react";
import { Copy, FileText, Trash2, Upload } from "lucide-react";
import { deleteObject, ref as sref } from "firebase/storage";
import { storage } from "../firebase";
import { useList } from "../hooks/useDb";
import { del, logAction } from "../lib/db";
import { bytes, fmtDate } from "../lib/format";
import { useToast } from "../context/ToastContext";
import { ALLOWED, uploadFile } from "../components/forms/ImageField";
import { Confirm, Empty, ErrorState, PageHeader, Spinner, TableSkeleton } from "../components/ui/basics";

export default function Media() {
  const { rows, loading, error, retry } = useList("media"); const t = useToast(); const input = useRef<HTMLInputElement>(null);
  const [q, setQ] = useState(""); const [type, setType] = useState(""); const [pct, setPct] = useState<number | null>(null); const [kill, setKill] = useState<any>(null); const [busy, setBusy] = useState(false); const [err, setErr] = useState("");
  const view = rows.filter((m) => (!type || (type === "pdf" ? m.type === "application/pdf" : m.type?.startsWith("image/"))) && (!q || m.name.toLowerCase().includes(q.toLowerCase()))).sort((a, b) => b.createdAt - a.createdAt);
  const used = rows.reduce((s, m) => s + (m.size || 0), 0);
  const upload = async (files: FileList | null) => { if (!files?.length) return; setErr(""); try { for (const f of Array.from(files)) { setPct(0); await uploadFile(f, setPct); } logAction("upload", `${files.length} file(s)`); t.ok("Upload complete."); } catch (e: any) { const m = e?.message && /allowed|larger/.test(e.message) ? e.message : null; const msg = m || (await import("../lib/format")).errMsg(e); setErr(msg); t.fail(msg, "upload"); } finally { setPct(null); } };
  const remove = async () => { setBusy(true); try { try { await deleteObject(sref(storage, kill.path)); } catch (e: any) { if (e?.code !== "storage/object-not-found") throw e; } await del(`media/${kill.id}`); logAction("media-delete", kill.name); t.ok("Deleted."); setKill(null); } catch (e) { t.fail(e, "media"); } finally { setBusy(false); } };
  if (loading) return <><PageHeader title="Media library" /><TableSkeleton /></>; if (error) return <ErrorState message={error} onRetry={retry} />;
  return (<><PageHeader title="Media library" sub={`${rows.length} files, ${bytes(used)} used (sum of uploaded file sizes recorded here)`}>
    <button className="btn-primary" disabled={pct !== null} onClick={() => input.current?.click()}>{pct !== null ? <><Spinner /> {pct}%</> : <><Upload size={16} /> Upload</>}</button><input ref={input} type="file" hidden multiple accept={ALLOWED.join(",")} onChange={(e) => { upload(e.target.files); e.target.value = ""; }} /></PageHeader>
    {err && <div role="alert" className="mb-4 rounded-xl border border-red-200 bg-red-50 dark:bg-red-950 dark:border-red-900 p-4 text-sm text-red-700 dark:text-red-200">{err}</div>}
    <div className="flex flex-wrap gap-2 mb-4"><input className="input max-w-xs" placeholder="Search files" aria-label="Search files" value={q} onChange={(e) => setQ(e.target.value)} /><select className="input !w-auto" aria-label="File type" value={type} onChange={(e) => setType(e.target.value)}><option value="">All types</option><option value="image">Images</option><option value="pdf">PDFs</option></select></div>
    {!view.length ? <Empty title="No files" hint="Upload images or PDFs. Uploads need Firebase Storage enabled for this project." /> : <div className="grid gap-4 grid-cols-2 md:grid-cols-3 xl:grid-cols-4">{view.map((m) => (
      <figure key={m.id} className="card overflow-hidden"><div className="aspect-video bg-slate-100 dark:bg-slate-800 grid place-items-center">{m.type?.startsWith("image/") ? <img src={m.url} alt={m.name} loading="lazy" className="h-full w-full object-cover" /> : <FileText className="text-slate-400" />}</div>
        <figcaption className="p-3"><p className="text-sm font-medium truncate" title={m.name}>{m.name}</p><p className="text-xs text-slate-500">{bytes(m.size)} / {fmtDate(m.createdAt)}</p>
          <div className="flex gap-1 mt-2"><button className="btn-ghost !py-1.5 flex-1" onClick={async () => { try { await navigator.clipboard.writeText(m.url); t.ok("URL copied."); } catch { t.fail("Copy failed. Select the URL manually."); } }}><Copy size={14} /> Copy URL</button><button className="btn-danger !p-2" aria-label={`Delete ${m.name}`} onClick={() => setKill(m)}><Trash2 size={14} /></button></div></figcaption></figure>))}</div>}
    <Confirm open={!!kill} title="Delete file?" body={<>{kill?.name} will be removed from storage. Pages that use its URL will show a broken image.</>} busy={busy} onCancel={() => setKill(null)} onConfirm={remove} /></>);
}
