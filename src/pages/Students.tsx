import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Ban, CheckCircle2, Trash2, UserPlus } from "lucide-react";
import { useDb, useList } from "../hooks/useDb";
import { del, logAction, multi, patch, setEnrollment } from "../lib/db";
import { fmtDate, fmtDateTime, toList } from "../lib/format";
import { downloadCsv } from "../lib/csv";
import { useToast } from "../context/ToastContext";
import { useAuth } from "../context/AuthContext";
import DataTable from "../components/ui/DataTable";
import { Badge, Confirm, ErrorState, Modal, PageHeader, Spinner, TableSkeleton } from "../components/ui/basics";

export default function Students() {
  const users = useList("users"); const enr = useDb<any>("enrollments"); const prog = useDb<any>("progress"); const courses = useList("publicCourses"); const t = useToast(); const { can } = useAuth();
  const [sp, setSp] = useSearchParams(); const [status, setStatus] = useState(""); const [activity, setActivity] = useState(""); const [course, setCourse] = useState(""); const [busy, setBusy] = useState(false); const [kill, setKill] = useState<any>(null); const [pick, setPick] = useState("");
  const title = (id: string) => courses.rows.find((c) => c.id === id)?.title || id;
  const rows = useMemo(() => users.rows.map((u) => { const e = enr.data?.[u.id] || {}; const p = prog.data?.[u.id] || {}; const ps = Object.values(p) as any[];
    const last = Math.max(0, ...ps.map((x) => x.lastWatchedAt || 0)); const avg = Object.keys(e).length ? Math.round(Object.keys(e).reduce((s, c) => s + (p[c]?.percentage || 0), 0) / Object.keys(e).length) : 0;
    return { ...u, enrolled: Object.keys(e).length, avg, last, enrollments: e, progress: p }; }), [users.rows, enr.data, prog.data]);
  const view = rows.filter((u) => (!status || (status === "blocked") === !!u.blocked) && (!course || u.enrollments[course]) && (!activity || (activity === "active" ? u.last > Date.now() - 30 * 864e5 : u.last <= Date.now() - 30 * 864e5)));
  const focus = sp.get("focus"); const cur = rows.find((u) => u.id === focus); const close = () => { sp.delete("focus"); setSp(sp, { replace: true }); };
  useEffect(() => { setPick(""); }, [focus]);
  const run = async (fn: () => Promise<any>, ok: string) => { setBusy(true); try { await fn(); t.ok(ok); } catch (e) { t.fail(e, "students"); } finally { setBusy(false); } };
  if (users.loading || enr.loading || prog.loading) return <><PageHeader title="Students" /><TableSkeleton /></>; const bad = users.error || enr.error || prog.error; if (bad) return <ErrorState message={bad} onRetry={() => { users.retry(); enr.retry(); prog.retry(); }} />;
  const history = cur ? [{ at: cur.createdAt, s: "Registered" }, ...Object.entries(cur.enrollments).map(([c, v]: any) => ({ at: v.enrolledAt, s: `Enrolled in ${title(c)}` })), ...Object.entries(cur.progress).filter(([, v]: any) => v.lastWatchedAt).map(([c, v]: any) => ({ at: v.lastWatchedAt, s: `Studied ${title(c)} (${v.percentage || 0}%)` }))].sort((a, b) => b.at - a.at) : [];
  return (<>
    <PageHeader title="Students" sub={`${rows.length} registered`}><button className="btn-ghost" onClick={() => downloadCsv("students.csv", view.map((u) => ({ name: u.name || "", email: u.email, registered: fmtDate(u.createdAt), status: u.blocked ? "blocked" : "active", enrolled: u.enrolled, avg_progress: u.avg, last_activity: u.last ? fmtDate(u.last) : "" })))}>Export CSV</button></PageHeader>
    <DataTable rows={view} searchText={(u) => `${u.name || ""} ${u.email}`} onRow={(u) => { sp.set("focus", u.id); setSp(sp); }} empty="No students found"
      filters={<><select className="input !w-auto" aria-label="Status" value={status} onChange={(e) => setStatus(e.target.value)}><option value="">All accounts</option><option value="active">Active</option><option value="blocked">Blocked</option></select>
        <select className="input !w-auto" aria-label="Activity" value={activity} onChange={(e) => setActivity(e.target.value)}><option value="">Any activity</option><option value="active">Studied in last 30 days</option><option value="idle">No activity in 30 days</option></select>
        <select className="input !w-auto" aria-label="Course" value={course} onChange={(e) => setCourse(e.target.value)}><option value="">Any course</option>{courses.rows.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}</select></>}
      cols={[{ key: "name", label: "Student", sort: (u) => (u.name || u.email).toLowerCase(), render: (u) => <div><p className="font-medium">{u.name || "-"}</p><p className="text-xs text-slate-500">{u.email}</p></div> }, { key: "reg", label: "Registered", hideOnMobile: true, sort: (u) => u.createdAt, render: (u) => fmtDate(u.createdAt) },
        { key: "st", label: "Status", render: (u) => <Badge tone={u.blocked ? "red" : "green"}>{u.blocked ? "Blocked" : "Active"}</Badge> }, { key: "en", label: "Courses", sort: (u) => u.enrolled, render: (u) => u.enrolled }, { key: "pr", label: "Avg progress", hideOnMobile: true, sort: (u) => u.avg, render: (u) => `${u.avg}%` }, { key: "la", label: "Last activity", hideOnMobile: true, sort: (u) => u.last, render: (u) => (u.last ? fmtDate(u.last) : "-") }]} />
    <Modal wide open={!!focus} title={cur ? cur.name || cur.email : "Student"} onClose={close}>{!cur ? <p className="text-sm text-slate-500">Student not found.</p> : <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-2 text-sm"><span>{cur.email}</span><Badge tone={cur.blocked ? "red" : "green"}>{cur.blocked ? "Blocked" : "Active"}</Badge><span className="text-slate-500">Joined {fmtDate(cur.createdAt)}</span></div>
      <div className="flex flex-wrap gap-2"><button className={cur.blocked ? "btn-ghost" : "btn-danger"} disabled={busy} onClick={() => run(async () => { await patch(`users/${cur.id}`, { blocked: !cur.blocked }); logAction(cur.blocked ? "unblock" : "block", cur.email); }, cur.blocked ? "Unblocked." : "Blocked.")}>{cur.blocked ? <CheckCircle2 size={16} /> : <Ban size={16} />} {cur.blocked ? "Unblock" : "Block student"}</button>
        {can("students") && <button className="btn-danger" onClick={() => setKill(cur)}><Trash2 size={16} /> Remove account data</button>}</div>
      <section><h3 className="font-display font-bold mb-2">Enrollments and progress</h3>{!cur.enrolled ? <p className="text-sm text-slate-500">Not enrolled in any course.</p> : <ul className="divide-y divide-slate-100 dark:divide-slate-800">{Object.entries(cur.enrollments).map(([c, v]: any) => (
        <li key={c} className="py-2 flex flex-wrap items-center gap-2 text-sm"><span className="flex-1 min-w-0 truncate">{title(c)}</span><Badge tone={v.status === "active" ? "green" : v.status === "pending" ? "amber" : "red"}>{v.status}</Badge><span className="text-slate-500">{cur.progress[c]?.percentage || 0}%</span>
          <button className="btn-ghost !py-1.5" disabled={busy} onClick={() => run(() => setEnrollment(cur.id, c, v.status === "active" ? "cancelled" : "active"), "Updated.")}>{v.status === "active" ? "Revoke" : "Approve"}</button><button className="btn-danger !py-1.5" disabled={busy} onClick={() => run(async () => { await del(`enrollments/${cur.id}/${c}`); logAction("enrollment", `removed ${cur.id}/${c}`); }, "Enrollment removed.")}>Remove</button></li>))}</ul>}
        <div className="flex gap-2 mt-3"><select className="input" aria-label="Course to enroll" value={pick} onChange={(e) => setPick(e.target.value)}><option value="">Enroll in a course</option>{courses.rows.filter((c) => c.status === "published" && !cur.enrollments[c.id]).map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}</select>
          <button className="btn-primary shrink-0" disabled={!pick || busy} onClick={() => run(() => setEnrollment(cur.id, pick, "active", true), "Enrolled.")}>{busy ? <Spinner /> : <UserPlus size={16} />} Enroll</button></div></section>
      <section><h3 className="font-display font-bold mb-2">Activity history</h3><ul className="text-sm space-y-1 max-h-48 overflow-y-auto">{history.map((h, i) => <li key={i} className="flex justify-between gap-3"><span>{h.s}</span><span className="text-slate-500 text-xs shrink-0">{fmtDateTime(h.at)}</span></li>)}</ul></section></div>}</Modal>
    <Confirm open={!!kill} title="Remove account data?" typeToConfirm="REMOVE" confirmLabel="Remove" busy={busy} onCancel={() => setKill(null)} body={<>Deletes {kill?.email}'s profile, enrollments and progress from the database. Their sign-in account in Firebase Authentication is <b>not</b> deleted (that needs the Firebase console or Admin SDK), so they could register a new profile. To stop access, use Block instead.</>}
      onConfirm={() => run(async () => { await multi({ [`users/${kill.id}`]: null, [`enrollments/${kill.id}`]: null, [`progress/${kill.id}`]: null }); logAction("remove-student", kill.email); setKill(null); close(); }, "Account data removed.")} />
  </>);
}
