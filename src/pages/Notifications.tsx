import { useState } from "react";
import { Link } from "react-router-dom";
import { Bell, Check, Trash2 } from "lucide-react";
import { useNotifications } from "../hooks/useNotifications";
import { multi } from "../lib/db";
import { fmtDateTime } from "../lib/format";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { Badge, Empty, PageHeader } from "../components/ui/basics";

export default function Notifications() {
  const { list, unread } = useNotifications(); const { user } = useAuth(); const t = useToast(); const [f, setF] = useState(""); const [kind, setKind] = useState("");
  const mark = async (ids: string[], v: any) => { try { await multi(Object.fromEntries(ids.map((i) => [`adminReads/${user!.uid}/${i}`, v]))); } catch (e) { t.fail(e); } };
  const view = list.filter((n) => (!f || !n.read) && (!kind || n.kind === kind));
  return (<><PageHeader title="Notifications" sub={`${unread} unread. Built live from new students, enrollments, messages and published courses.`}>
    <select className="input !w-auto" aria-label="Type" value={kind} onChange={(e) => setKind(e.target.value)}><option value="">All types</option><option value="student">Registrations</option><option value="enrollment">Enrollments</option><option value="contact">Messages</option><option value="course">Courses</option><option value="alert">Alerts</option></select>
    <button className="btn-ghost" onClick={() => setF(f ? "" : "unread")}>{f ? "Show all" : "Unread only"}</button><button className="btn-ghost" disabled={!unread} onClick={() => mark(list.filter((n) => !n.read).map((n) => n.id), true)}><Check size={16} /> Mark all read</button></PageHeader>
    {!view.length ? <Empty title="No notifications" hint="New activity will appear here." /> : <ul className="card divide-y divide-slate-100 dark:divide-slate-800 max-w-3xl">{view.slice(0, 100).map((n) => (
      <li key={n.id} className="flex items-start gap-3 p-4"><Bell size={16} className={`mt-1 shrink-0 ${n.read ? "text-slate-300" : "text-brand"}`} /><div className="flex-1 min-w-0"><Link to={n.to} className={`text-sm ${n.read ? "" : "font-semibold"}`} onClick={() => !n.read && mark([n.id], true)}>{n.title}</Link><p className="text-sm text-slate-500 truncate">{n.body}</p><p className="text-xs text-slate-400">{fmtDateTime(n.at)}</p></div>
        {n.kind === "alert" && <Badge tone="amber">alert</Badge>}{!n.read && <button className="btn-ghost !p-2" aria-label="Mark read" onClick={() => mark([n.id], true)}><Check size={14} /></button>}<button className="btn-ghost !p-2" aria-label="Delete notification" onClick={() => mark([n.id], "x")}><Trash2 size={14} /></button></li>))}</ul>}</>);
}
