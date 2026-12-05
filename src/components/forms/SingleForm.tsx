import { FormEvent, useEffect, useState } from "react";
import { useDb } from "../../hooks/useDb";
import { patch, logAction } from "../../lib/db";
import { useToast } from "../../context/ToastContext";
import { ErrorState, Spinner, TableSkeleton } from "../ui/basics";
import FormFields, { FDef, normalize, validate } from "./FormFields";

/** Edits fields at one database path (merge, never replaces siblings). */
export default function SingleForm({ path, title, fields, note, mapOut }: { path: string; title: string; fields: FDef[]; note?: string; mapOut?: (o: any) => Record<string, any> }) {
  const { data, loading, error, retry } = useDb<any>(path); const [v, setV] = useState<any>({}); const [busy, setBusy] = useState(false); const t = useToast();
  useEffect(() => { setV(data || {}); }, [data]);
  if (loading) return <TableSkeleton rows={3} />; if (error) return <ErrorState message={error} onRetry={retry} />;
  const save = async (e: FormEvent) => { e.preventDefault(); const bad = validate(fields, v); if (bad) return t.fail(bad);
    setBusy(true); try { const o = normalize(fields, v); await patch(path, mapOut ? mapOut(o) : o); logAction("update", path); t.ok("Saved."); } catch (er) { t.fail(er, path); } finally { setBusy(false); } };
  return <form onSubmit={save} className="card p-5 space-y-4" noValidate><h2 className="font-display font-bold text-lg">{title}</h2>{note && <p className="text-xs text-slate-500">{note}</p>}
    <FormFields fields={fields} v={v} set={(k, x) => setV((p: any) => ({ ...p, [k]: x }))} /><button className="btn-primary" disabled={busy}>{busy && <Spinner />} Save changes</button></form>;
}
