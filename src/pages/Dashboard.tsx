import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis, Legend } from "recharts";
import { Users, UserCheck, BookOpen, Eye, FileText, Boxes, Video, GraduationCap, Gift, CreditCard, Plus, Mail, Home as HomeI } from "lucide-react";
import { useDb, useLast } from "../hooks/useDb";
import { useAuth } from "../context/AuthContext";
import { toList, fmtDate, fmtDateTime, dayKey } from "../lib/format";
import { DashboardSkeleton, ErrorState, PageHeader, Stat, Empty, Skel } from "../components/ui/basics";

const COLORS = ["#2563eb", "#0b1f4d", "#7c3aed", "#0ea5e9", "#14b8a6", "#f59e0b", "#ef4444", "#64748b"];
export const rangeSeries = (times: number[], days: number) => {
  const end = new Date(); end.setHours(0, 0, 0, 0); const span = days || Math.max(1, Math.ceil((Date.now() - Math.min(Date.now(), ...times.filter(Boolean))) / 86400000) + 1); const n = Math.min(span, 365);
  const map: Record<string, number> = {}; for (let i = n - 1; i >= 0; i--) map[dayKey(end.getTime() - i * 86400000)] = 0; times.forEach((t) => { const k = dayKey(t); if (k in map) map[k]++; });
  return Object.entries(map).map(([d, v]) => ({ d: d.slice(5), v }));
};
export default function Dashboard() {
  const { can } = useAuth(); const [days, setDays] = useState(30);
  const users = useDb<any>(can("students") ? "users" : null); const drafts = useDb<any>(can("courses") ? "courseDrafts" : null); const cats = useDb<any>(can("categories") ? "categories" : null); const mods = useDb<any>(can("structure") ? "modules" : null); const les = useDb<any>(can("structure") ? "lessons" : null);
  const enr = useDb<any>(can("enrollments") ? "enrollments" : null); const prog = useDb<any>(can("analytics") ? "progress" : null); const logs = useLast(can("system") ? "adminLogs" : null, "at", 8);
  const srcs = [users, drafts, cats, mods, les, enr, prog];
  const d = useMemo(() => {
    const courses = can("courses") ? toList(drafts.data) : []; const u = toList(users.data); const flat = Object.entries(enr.data || {}).flatMap(([uid, cs]: any) => Object.entries(cs).map(([cid, v]: any) => ({ uid, cid, ...v })));
    const monthAgo = Date.now() - 30 * 864e5; const active = new Set<string>(); Object.entries(prog.data || {}).forEach(([uid, cs]: any) => Object.values(cs).forEach((p: any) => p.lastWatchedAt > monthAgo && active.add(uid)));
    const per: Record<string, number> = {}; flat.forEach((e) => (per[e.cid] = (per[e.cid] || 0) + 1));
    const inRange = (t: number) => !days || t >= Date.now() - days * 864e5; const catCount: Record<string, number> = {}; courses.forEach((c) => { const n = cats.data?.[c.categoryId]?.name || "Uncategorized"; catCount[n] = (catCount[n] || 0) + 1; });
    return { courses, u, flat, active: active.size, published: courses.filter((c) => c.status === "published").length,
      modules: Object.values(mods.data || {}).reduce((s: number, x: any) => s + Object.keys(x).length, 0), lessons: Object.values(les.data || {}).reduce((s: number, x: any) => s + Object.keys(x).length, 0),
      free: courses.filter((c) => c.accessType === "free").length, paid: courses.filter((c) => c.accessType === "paid").length,
      regs: rangeSeries(u.map((x) => x.createdAt).filter(inRange), days), enrs: rangeSeries(flat.map((x) => x.enrolledAt).filter(inRange), days),
      perf: courses.map((c) => ({ name: c.title.slice(0, 18), v: per[c.id] || 0 })).sort((a, b) => b.v - a.v).slice(0, 8), cat: Object.entries(catCount).map(([name, v]) => ({ name, v })),
      recentU: [...u].sort((a, b) => b.createdAt - a.createdAt).slice(0, 5), recentE: [...flat].sort((a, b) => b.enrolledAt - a.enrolledAt).slice(0, 5), titles: drafts.data || {} };
  }, [users.data, drafts.data, cats.data, mods.data, les.data, enr.data, prog.data, days]);
  if (srcs.some((s) => s.loading)) return <DashboardSkeleton />; const bad = srcs.find((s) => s.error); if (bad) return <ErrorState message={bad.error!} onRetry={bad.retry} />;
  const tile = (I: any, l: string, v: any, show = true) => show ? <Stat key={l} icon={I} label={l} value={v} /> : null;
  const Chart = ({ title, children, empty }: any) => <div className="card p-4"><h2 className="font-display font-bold mb-3">{title}</h2><div className="h-64">{empty ? <p className="text-sm text-slate-500 grid place-items-center h-full">No data in this range.</p> : <ResponsiveContainer>{children}</ResponsiveContainer>}</div></div>;
  return (<>
    <PageHeader title="Overview" sub="Live numbers from your Firebase database.">
      <select className="input !w-auto" aria-label="Date range" value={days} onChange={(e) => setDays(Number(e.target.value))}><option value={7}>Last 7 days</option><option value={30}>Last 30 days</option><option value={90}>Last 90 days</option><option value={0}>All time</option></select></PageHeader>
    <div className="grid gap-3 grid-cols-2 lg:grid-cols-4">{[tile(Users, "Total students", d.u.length, can("students")), tile(UserCheck, "Active (30 days)", d.active, can("analytics")), tile(BookOpen, "Total courses", d.courses.length, can("courses")), tile(Eye, "Published", d.published, can("courses")), tile(FileText, "Drafts", d.courses.length - d.published, can("courses")),
      tile(Boxes, "Modules", d.modules, can("structure")), tile(Video, "Lessons", d.lessons, can("structure")), tile(GraduationCap, "Enrollments", d.flat.length, can("enrollments")), tile(Gift, "Free courses", d.free), tile(CreditCard, "Paid courses", d.paid)]}</div>
    <div className="flex flex-wrap gap-2 mt-5 no-print">{can("courses") && <Link to="/courses/new" className="btn-primary"><Plus size={16} /> New course</Link>}{can("structure") && <Link to="/structure" className="btn-ghost"><Video size={16} /> Add lessons</Link>}{can("contacts") && <Link to="/contacts" className="btn-ghost"><Mail size={16} /> Messages</Link>}{can("homepage") && <Link to="/homepage" className="btn-ghost"><HomeI size={16} /> Edit homepage</Link>}</div>
    <div className="grid gap-4 lg:grid-cols-2 mt-6">
      {can("enrollments") && <Chart title="Enrollments" empty={!d.enrs.some((x) => x.v)}><AreaChart data={d.enrs}><CartesianGrid strokeDasharray="3 3" opacity={0.3} /><XAxis dataKey="d" fontSize={11} /><YAxis allowDecimals={false} fontSize={11} /><Tooltip /><Area dataKey="v" name="Enrollments" stroke="#2563eb" fill="#2563eb33" /></AreaChart></Chart>}
      {can("students") && <Chart title="Student registrations" empty={!d.regs.some((x) => x.v)}><BarChart data={d.regs}><CartesianGrid strokeDasharray="3 3" opacity={0.3} /><XAxis dataKey="d" fontSize={11} /><YAxis allowDecimals={false} fontSize={11} /><Tooltip /><Bar dataKey="v" name="Registrations" fill="#0b1f4d" radius={[4, 4, 0, 0]} /></BarChart></Chart>}
      {can("enrollments") && <Chart title="Course performance (enrollments)" empty={!d.perf.some((x) => x.v)}><BarChart data={d.perf} layout="vertical"><CartesianGrid strokeDasharray="3 3" opacity={0.3} /><XAxis type="number" allowDecimals={false} fontSize={11} /><YAxis type="category" dataKey="name" width={110} fontSize={11} /><Tooltip /><Bar dataKey="v" name="Enrollments" fill="#7c3aed" radius={[0, 4, 4, 0]} /></BarChart></Chart>}
      {can("categories") && <Chart title="Courses by category" empty={!d.cat.length}><PieChart><Pie data={d.cat} dataKey="v" nameKey="name" outerRadius={90}>{d.cat.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}</Pie><Tooltip /><Legend /></PieChart></Chart>}
    </div>
    <div className="grid gap-4 lg:grid-cols-3 mt-6">
      {can("students") && <List title="Recent registrations" items={d.recentU.map((u) => [u.name || u.email, fmtDate(u.createdAt)])} />}
      {can("enrollments") && <List title="Recent enrollments" items={d.recentE.map((e) => [`${d.u.find((u) => u.id === e.uid)?.email || e.uid} in ${d.titles[e.cid]?.title || e.cid}`, fmtDate(e.enrolledAt)])} />}
      {can("system") && (logs.loading ? <Skel className="h-48" /> : <List title="Recent admin activity" items={logs.rows.map((l) => [`${l.email}: ${l.action} ${l.detail || ""}`, fmtDateTime(l.at)])} />)}
    </div></>);
}
const List = ({ title, items }: { title: string; items: string[][] }) => (<div className="card p-4"><h2 className="font-display font-bold mb-2">{title}</h2>{!items.length ? <p className="text-sm text-slate-500">Nothing yet.</p> : <ul className="divide-y divide-slate-100 dark:divide-slate-800">{items.map(([a, b], i) => <li key={i} className="py-2 text-sm flex justify-between gap-3"><span className="truncate">{a}</span><span className="text-slate-500 shrink-0 text-xs">{b}</span></li>)}</ul>}</div>);
