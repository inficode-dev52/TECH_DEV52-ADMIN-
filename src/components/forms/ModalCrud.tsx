import { ReactNode, useState } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { useList } from "../../hooks/useDb";
import { del, write, newId, logAction } from "../../lib/db";
import { slugify } from "../../lib/format";
import { useToast } from "../../context/ToastContext";
import DataTable, { Col } from "../ui/DataTable";
import { Confirm, ErrorState, Modal, PageHeader, Spinner, TableSkeleton } from "../ui/basics";
import FormFields, { FDef, normalize, validate } from "./FormFields";

interface Props { path: string; title: string; sub?: string; fields: FDef[]; cols: Col[]; searchText?: (r: any) => string; defaults?: any; noun: string; defaultSort?: { key: string; dir: "asc" | "desc" };
  beforeSave?: (out: any, rows: any[], id: string | null) => any; afterSave?: (id: string, out: any) => Promise<void>; afterDelete?: (row: any) => Promise<void>; guardDelete?: (row: any) => Promise<string | null>; rowActions?: (r: any) => ReactNode; header?: ReactNode; filters?: ReactNode; filterRows?: (rows: any[]) => any[]; embedded?: boolean; readOnly?: boolean }
/** Generic Firebase-backed CRUD: list, search, sort, paginate, add/edit modal, confirm delete, bulk delete. */
export default function ModalCrud(p: Props) {
  const { rows, loading, error, retry } = useList(p.path); const t = useToast();
  const [form, setForm] = useState<any | null>(null); const [busy, setBusy] = useState(false); const [kill, setKill] = useState<any[] | null>(null);
  const save = async () => {
    const bad = validate(p.fields, form); if (bad) return t.fail(bad);
    setBusy(true);
    try { let out = normalize(p.fields, form); p.fields.forEach((f) => { if (f.slugFrom) out[f.key] = slugify(out[f.key] || out[f.slugFrom] || ""); });
      const id = form.id || newId(p.path); const keep = { ...(form.id ? rows.find((r) => r.id === form.id) : {}), ...out }; delete keep.id;
      out = p.beforeSave ? await p.beforeSave(keep, rows, form.id || null) : keep; out.updatedAt = Date.now(); if (!form.id && !out.createdAt) out.createdAt = Date.now();
      await write(`${p.path}/${id}`, out); await p.afterSave?.(id, out); logAction(form.id ? "update" : "create", `${p.path}/${id}`); t.ok(form.id ? "Changes saved." : `${p.noun} created.`); setForm(null);
    } catch (e) { t.fail(e, p.path); } finally { setBusy(false); }
  };
  const remove = async () => { if (!kill) return; setBusy(true); try { for (const r of kill) { const g = await p.guardDelete?.(r); if (g) throw new Error(g); await del(`${p.path}/${r.id}`); await p.afterDelete?.(r); } logAction("delete", `${p.path} x${kill.length}`); t.ok("Deleted."); setKill(null); } catch (e) { t.fail(e, p.path); } finally { setBusy(false); } };
  const data = p.filterRows ? p.filterRows(rows) : rows;
  return (<>
    {!p.embedded && <PageHeader title={p.title} sub={p.sub}>{p.header}{!p.readOnly && <button className="btn-primary" onClick={() => setForm({ ...(p.defaults || {}) })}><Plus size={16} /> Add {p.noun.toLowerCase()}</button>}</PageHeader>}
    {p.embedded && !p.readOnly && <div className="flex justify-end mb-3"><button className="btn-primary" onClick={() => setForm({ ...(p.defaults || {}) })}><Plus size={16} /> Add {p.noun.toLowerCase()}</button></div>}
    {loading ? <TableSkeleton /> : error ? <ErrorState message={error} onRetry={retry} /> :
      <DataTable rows={data} cols={p.cols} searchText={p.searchText} defaultSort={p.defaultSort} filters={p.filters} empty={`No ${p.noun.toLowerCase()} records yet`}
        bulk={p.readOnly ? undefined : [{ label: "Delete selected", danger: true, run: (r) => setKill(r) }]}
        actions={(r) => <>{p.rowActions?.(r)}{!p.readOnly && <><button className="btn-ghost !p-2" aria-label="Edit" onClick={() => setForm({ ...r })}><Pencil size={15} /></button><button className="btn-danger !p-2" aria-label="Delete" onClick={() => setKill([r])}><Trash2 size={15} /></button></>}</>} />}
    <Modal open={!!form} title={form?.id ? `Edit ${p.noun.toLowerCase()}` : `Add ${p.noun.toLowerCase()}`} onClose={() => setForm(null)}>{form && <>
      <FormFields fields={p.fields} v={form} set={(k, x) => setForm((f: any) => ({ ...f, [k]: x }))} />
      <div className="mt-5 flex justify-end gap-2"><button className="btn-ghost" onClick={() => setForm(null)}>Cancel</button><button className="btn-primary" disabled={busy} onClick={save}>{busy && <Spinner />} Save</button></div></>}</Modal>
    <Confirm open={!!kill} title="Delete permanently?" body={<>This will delete {kill?.length} {p.noun.toLowerCase()} record{kill?.length === 1 ? "" : "s"}. This cannot be undone.</>} busy={busy} onCancel={() => setKill(null)} onConfirm={remove} />
  </>);
}
