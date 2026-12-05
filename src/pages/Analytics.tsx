import { useMemo, useState } from "react";
import { Printer, Download } from "lucide-react";
import { Bar, BarChart, CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { useDb } from "../hooks/useDb";
import { toList, fmtDate } from "../lib/format";
import { downloadCsv } from "../lib/csv";
import { rangeSeries } from "./Dashboard";
import DataTable from "../components/ui/DataTable";
import { DashboardSkeleton, ErrorState, PageHeader, Badge } from "../components/ui/basics";

export default function Analytics() {
  const users = useDb<any>("users"); const enr = useDb<any>("enrollments"); const prog = useDb<any>("progress"); const drafts = useDb<any>("publicCourses"); const [days, setDays] = useState(30);
  const d = useMemo(() => {
    const cut = days ? Date.now() - days * 864e5 : 0; const courses = toList(drafts.data); const u = toList(users.data);
    const flat = Object.entries(enr.data || {}).flatMap(([uid, cs]: any) => Object.entries(cs).map(([cid, v]: any) => ({ uid, cid, ...v })));
    const perf = courses.map((c) => { const e = flat.filter((x) => x.cid === c.id); const ps = Object.values(prog.data || {}).map((p: any) => p[c.id]).filter(Boolean) as any[];
      return { id: c.id, course: c.title, enrollments: e.length, in_range: e.filter((x) => (x.enrolledAt || 0) >= cut).length, active: e.filter((x) => x.status === "active").length, avg_progress: ps.length ? Math.round(ps.reduce((s, p) => s + (p.percentage || 0), 0) / ps.length) : 0, completed: ps.filter((p) => p.percentage === 100).length }; }).sort((a, b) => b.enrollments - a.enrollments);
    const act = u.map((x) => { const ps = Object.values(prog.data?.[x.id] || {}) as any[]; const last = Math.max(0, ...ps.map((p) => p.lastWatchedAt || 0)); return { id: x.id, student: x.name || x.email, email: x.email, last_activity: last ? fmtDate(last) : "-", lastTs: last, courses: Object.keys(enr.data?.[x.id] || {}).length }; }).filter((x) => !days || x.lastTs >= cut).sort((a, b) => b.lastTs - a.lastTs);
    const st = { active: 0, pending: 0, cancelled: 0 } as Record<string, number>; flat.forEach((x) => (st[x.status] = (st[x.status] || 0) + 1));
    return { perf, act, st, regs: rangeSeries(u.map((x) => x.createdAt), days), enrs: rangeSeries(flat.map((x) => x.enrolledAt || 0).filter(Boolean), days) };
  }, [users.data, enr.data, prog.data, drafts.data, days]);
  const all = [users, enr, prog, drafts]; if (all.some((s) => s.loading)) return <DashboardSkeleton />; const bad = all.find((s) => s.error); if (bad) return <ErrorState message={bad.error!} onRetry={bad.retry} />;
  return (<>
    <PageHeader title="Analytics & reports" sub="Calculated from your database records. Nothing is estimated."><select className="input !w-auto" aria-label="Date range" value={days} onChange={(e) => setDays(Number(e.target.value))}><option value={7}>Last 7 days</option><option value={30}>Last 30 days</option><option value={90}>Last 90 days</option><option value={0}>All time</option></select>
      <button className="btn-ghost" onClick={() => window.print()}><Printer size={16} /> Print</button></PageHeader>
    <div className="grid gap-4 lg:grid-cols-2">
      <div className="card p-4"><h2 className="font-display font-bold mb-3">Registration trend</h2><div className="h-56"><ResponsiveContainer><LineChart data={d.regs}><CartesianGrid strokeDasharray="3 3" opacity={0.3} /><XAxis dataKey="d" fontSize={11} /><YAxis allowDecimals={false} fontSize={11} /><Tooltip /><Line dataKey="v" name="Registrations" stroke="#2563eb" dot={false} /></LineChart></ResponsiveContainer></div></div>
      <div className="card p-4"><h2 className="font-display font-bold mb-3">Enrollment trend</h2><div className="h-56"><ResponsiveContainer><BarChart data={d.enrs}><CartesianGrid strokeDasharray="3 3" opacity={0.3} /><XAxis dataKey="d" fontSize={11} /><YAxis allowDecimals={false} fontSize={11} /><Tooltip /><Bar dataKey="v" name="Enrollments" fill="#0b1f4d" radius={[4, 4, 0, 0]} /></BarChart></ResponsiveContainer></div></div></div>
    <div className="flex gap-2 mt-5"><Badge tone="green">Active {d.st.active}</Badge><Badge tone="amber">Pending {d.st.pending}</Badge><Badge tone="red">Cancelled {d.st.cancelled}</Badge></div>
    <section className="mt-6"><div className="flex items-center justify-between mb-2"><h2 className="font-display font-bold">Course popularity, completion and performance</h2><button className="btn-ghost no-print" onClick={() => downloadCsv("course-report.csv", d.perf.map(({ id, ...r }) => r))}><Download size={16} /> CSV</button></div>
      <DataTable rows={d.perf} searchText={(r: any) => r.course} empty="No courses yet" cols={[{ key: "course", label: "Course", sort: (r: any) => r.course }, { key: "enrollments", label: "Enrollments", sort: (r: any) => r.enrollments }, { key: "in_range", label: "In range", sort: (r: any) => r.in_range }, { key: "active", label: "Active", hideOnMobile: true, sort: (r: any) => r.active }, { key: "avg_progress", label: "Avg progress", sort: (r: any) => r.avg_progress, render: (r: any) => `${r.avg_progress}%` }, { key: "completed", label: "Completed", hideOnMobile: true, sort: (r: any) => r.completed }]} /></section>
    <section className="mt-6"><div className="flex items-center justify-between mb-2"><h2 className="font-display font-bold">Student activity</h2><button className="btn-ghost no-print" onClick={() => downloadCsv("student-activity.csv", d.act.map(({ id, lastTs, ...r }) => r))}><Download size={16} /> CSV</button></div>
      <DataTable rows={d.act} searchText={(r: any) => `${r.student} ${r.email}`} empty="No student activity in this range" cols={[{ key: "student", label: "Student", sort: (r: any) => r.student.toLowerCase(), render: (r: any) => <div><p>{r.student}</p><p className="text-xs text-slate-500">{r.email}</p></div> }, { key: "courses", label: "Courses", sort: (r: any) => r.courses }, { key: "last_activity", label: "Last activity", sort: (r: any) => r.lastTs }]} /></section></>);
}
