import { useState } from "react";
import { Mail, Trash2 } from "lucide-react";
import { useList } from "../hooks/useDb";
import { del, logAction, patch } from "../lib/db";
import { fmtDateTime } from "../lib/format";
import { useToast } from "../context/ToastContext";
import DataTable from "../components/ui/DataTable";
import { Badge, Confirm, ErrorState, Field, Modal, PageHeader, Spinner, TableSkeleton } from "../components/ui/basics";

const TYPES: [string, string][] = [["general", "General"], ["support", "Support request"], ["complaint", "Complaint"], ["feedback", "Feedback"]];
export default function Contacts() {
  const { rows, loading, error, retry } = useList("contacts"); const t = useToast(); const [f, setF] = useState({ read: "", status: "", type: "" }); const [cur, setCur] = useState<any>(null); const [kill, setKill] = useState<any[] | null>(null); const [busy, setBusy] = useState(false); const [note, setNote] = useState("");
  const save = async (id: string, v: any, msg = "Saved.") => { try { await patch(`contacts/${id}`, v); setCur((c: any) => (c && c.id === id ? { ...c, ...v } : c)); logAction("contact", `${id} ${Object.keys(v).join(",")}`); if (msg) t.ok(msg); } catch (e) { t.fail(e, "contacts"); } };
  const open = (r: any) => { setCur(r); setNote(r.replyNote || ""); if (!r.read) save(r.id, { read: true }, ""); };
  const view = rows.filter((r) => (!f.read || (f.read === "read") === !!r.read) && (!f.status || (r.status || "pending") === f.status) && (!f.type || (r.type || "general") === f.type)).sort((a, b) => b.createdAt - a.createdAt);
  if (loading) return <><PageHeader title="Contact & support" /><TableSkeleton /></>; if (error) return <ErrorState message={error} onRetry={retry} />;
  return (<>
    <PageHeader title="Contact & support" sub={`${rows.filter((r) => !r.read).length} unread, ${rows.filter((r) => (r.status || "pending") === "pending").length} pending`} />
    <DataTable rows={view} searchText={(r) => `${r.name} ${r.email} ${r.message}`} onRow={open} empty="No messages yet"
      filters={<><select className="input !w-auto" aria-label="Read state" value={f.read} onChange={(e) => setF({ ...f, read: e.target.value })}><option value="">Read and unread</option><option value="unread">Unread</option><option value="read">Read</option></select>
        <select className="input !w-auto" aria-label="Status" value={f.status} onChange={(e) => setF({ ...f, status: e.target.value })}><option value="">All statuses</option><option value="pending">Pending</option><option value="resolved">Resolved</option></select>
        <select className="input !w-auto" aria-label="Type" value={f.type} onChange={(e) => setF({ ...f, type: e.target.value })}><option value="">All types</option>{TYPES.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></>}
      bulk={[{ label: "Mark read", run: (r) => r.forEach((x) => save(x.id, { read: true }, "")) }, { label: "Mark resolved", run: (r) => r.forEach((x) => save(x.id, { status: "resolved", read: true }, "")) }, { label: "Delete", danger: true, run: (r) => setKill(r) }]}
      cols={[{ key: "n", label: "From", sort: (r) => r.name.toLowerCase(), render: (r) => <div><p className={r.read ? "" : "font-bold"}>{r.name}</p><p className="text-xs text-slate-500">{r.email}</p></div> }, { key: "m", label: "Message", hideOnMobile: true, render: (r) => <span className="line-clamp-1 max-w-xs">{r.message}</span> },
        { key: "t", label: "Type", hideOnMobile: true, render: (r) => TYPES.find(([k]) => k === (r.type || "general"))![1] }, { key: "s", label: "Status", render: (r) => <div className="flex gap-1">{!r.read && <Badge tone="blue">new</Badge>}<Badge tone={r.status === "resolved" ? "green" : "amber"}>{r.status || "pending"}</Badge>{r.replied && <Badge tone="violet">replied</Badge>}</div> }, { key: "d", label: "Received", hideOnMobile: true, sort: (r) => r.createdAt, render: (r) => fmtDateTime(r.createdAt) }]} />
    <Modal wide open={!!cur} title="Message" onClose={() => setCur(null)}>{cur && <div className="space-y-4"><div className="text-sm"><p className="font-medium">{cur.name} <a className="text-brand font-normal" href={`mailto:${cur.email}`}>{cur.email}</a></p><p className="text-xs text-slate-500">{fmtDateTime(cur.createdAt)}</p></div>
      <p className="rounded-xl bg-slate-50 dark:bg-slate-800 p-4 text-sm whitespace-pre-line">{cur.message}</p>
      <div className="grid gap-3 sm:grid-cols-2"><Field label="Type"><select className="input" value={cur.type || "general"} onChange={(e) => save(cur.id, { type: e.target.value })}>{TYPES.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></Field>
        <Field label="Status"><select className="input" value={cur.status || "pending"} onChange={(e) => save(cur.id, { status: e.target.value })}><option value="pending">Pending</option><option value="resolved">Resolved</option></select></Field></div>
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" className="h-5 w-5" checked={!!cur.replied} onChange={(e) => save(cur.id, { replied: e.target.checked })} /> Replied (mark manually)</label>
      <Field label="Internal note" hint="Visible to staff only. This panel does not send email; use the button to reply from your own mail app."><textarea className="input min-h-[80px]" value={note} onChange={(e) => setNote(e.target.value)} onBlur={() => note !== (cur.replyNote || "") && save(cur.id, { replyNote: note }, "Note saved.")} /></Field>
      <div className="flex flex-wrap gap-2 justify-between"><a className="btn-primary" href={`mailto:${cur.email}?subject=${encodeURIComponent("Re: your message to TECH_DEV52")}`}><Mail size={16} /> Reply in email app</a><div className="flex gap-2"><button className="btn-ghost" onClick={() => save(cur.id, { read: !cur.read })}>{cur.read ? "Mark unread" : "Mark read"}</button><button className="btn-danger" onClick={() => setKill([cur])}><Trash2 size={16} /> Delete</button></div></div></div>}</Modal>
    <Confirm open={!!kill} title="Delete messages?" body={<>{kill?.length} message(s) will be permanently deleted.</>} busy={busy} onCancel={() => setKill(null)} onConfirm={async () => { setBusy(true); try { for (const r of kill!) await del(`contacts/${r.id}`); logAction("delete", `contacts x${kill!.length}`); t.ok("Deleted."); setKill(null); setCur(null); } catch (e) { t.fail(e, "contacts"); } finally { setBusy(false); } }} />
  </>);
}
