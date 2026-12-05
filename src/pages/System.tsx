import { useEffect, useMemo, useRef, useState } from "react";
import { ref, onValue } from "firebase/database";
import { Download, Upload, Wifi, WifiOff } from "lucide-react";
import { db, firebaseConfig } from "../firebase";
import { useDb, useLast } from "../hooks/useDb";
import { logAction, multi, patch, read } from "../lib/db";
import { downloadJson } from "../lib/csv";
import { fmtDateTime } from "../lib/format";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { Badge, Confirm, PageHeader, Skel, Spinner } from "../components/ui/basics";

export const APP_VERSION = "1.0.0";
const NODES = ["courseDrafts", "courses", "publicCourses", "modules", "lessons", "categories", "announcements", "homepage", "socialLinks", "testimonials", "siteSettings"]; // restorable content nodes; users, admins, enrollments, progress are never restored
const EXTRA = ["contacts", "coupons", "refunds"];

export default function System() {
  const { role } = useAuth(); const t = useToast(); const [online, setOnline] = useState<boolean | null>(null); const [ms, setMs] = useState<number | null>(null); const [busy, setBusy] = useState(false);
  const d = { drafts: useDb<any>("courseDrafts"), pub: useDb<any>("publicCourses"), crs: useDb<any>("courses"), mods: useDb<any>("modules"), les: useDb<any>("lessons"), enr: useDb<any>("enrollments"), users: useDb<any>("users"), cats: useDb<any>("categories"), set: useDb<any>("siteSettings") };
  const errs = useLast("adminLogs", "at", 100); const file = useRef<HTMLInputElement>(null); const [restore, setRestore] = useState<any>(null); const [maint, setMaint] = useState(false); const [sel, setSel] = useState<Record<string, boolean>>(Object.fromEntries(NODES.map((n) => [n, true])));
  useEffect(() => { const off = onValue(ref(db, ".info/connected"), (s) => setOnline(s.val() === true)); return () => off(); }, []);
  const ping = async () => { const s = performance.now(); try { await read("siteSettings/siteName"); setMs(Math.round(performance.now() - s)); } catch (e) { t.fail(e); setMs(null); } };
  useEffect(() => { ping(); }, []);
  const issues = useMemo(() => { const out: string[] = []; if (Object.values(d).some((x) => x.loading || x.error)) return null;
    const drafts = d.drafts.data || {}, pub = d.pub.data || {}, crs = d.crs.data || {}, cats = d.cats.data || {}, users = d.users.data || {}; const slugs: Record<string, number> = {};
    Object.entries(drafts).forEach(([id, c]: any) => { if (!c.slug) out.push(`Course "${c.title || id}" has no slug.`); slugs[c.slug] = (slugs[c.slug] || 0) + 1; if (c.categoryId && !cats[c.categoryId]) out.push(`Course "${c.title}" uses a missing category.`);
      if (c.status === "published" && !crs[id]) out.push(`Course "${c.title}" is marked published but missing from /courses.`); if (c.status === "published" && c.visibility !== "hidden" && !pub[id]) out.push(`Course "${c.title}" is published but missing from /publicCourses.`); });
    Object.entries(slugs).forEach(([s, n]) => n > 1 && out.push(`Slug "${s}" is used by ${n} courses.`)); Object.keys(pub).forEach((id) => !drafts[id] && out.push(`Public course ${id} has no matching course record.`));
    Object.entries(d.les.data || {}).forEach(([cid, ls]: any) => { if (!drafts[cid]) out.push(`Lessons exist for missing course ${cid}.`); Object.values(ls).forEach((l: any) => { if (!d.mods.data?.[cid]?.[l.moduleId]) out.push(`Lesson "${l.title}" points to a missing module.`); }); });
    Object.entries(d.enr.data || {}).forEach(([uid, cs]: any) => { if (!users[uid]) out.push(`Enrollment for missing user ${uid}.`); Object.keys(cs).forEach((cid) => !drafts[cid] && out.push(`Enrollment ${uid} points to missing course ${cid}.`)); }); return out; }, [d.drafts.data, d.pub.data, d.crs.data, d.les.data, d.mods.data, d.enr.data, d.users.data, d.cats.data, d.drafts.loading, d.pub.loading]);
  const backup = async () => { setBusy(true); try { const out: any = { _meta: { app: "TECH_DEV52", version: APP_VERSION, createdAt: Date.now() } }; const skipped: string[] = [];
    for (const n of [...NODES.filter((x) => sel[x]), ...EXTRA.filter(() => false)]) { try { out[n] = await read(n); } catch { skipped.push(n); } }
    downloadJson(`techdev52-backup-${new Date().toISOString().slice(0, 10)}.json`, out); logAction("backup", Object.keys(out).join(",")); t.ok(skipped.length ? `Backup saved. Could not read: ${skipped.join(", ")}.` : "Backup downloaded."); } catch (e) { t.fail(e, "backup"); } finally { setBusy(false); } };
  const pick = async (f?: File) => { if (!f) return; try { const j = JSON.parse(await f.text()); const keys = Object.keys(j).filter((k) => k !== "_meta"); const bad = keys.filter((k) => !NODES.includes(k)); if (!keys.length) throw new Error("The file has no data."); if (bad.length) throw new Error(`Not allowed in a restore: ${bad.join(", ")}.`); setRestore({ data: j, keys, name: f.name }); } catch (e: any) { t.fail(e.message || "Not a valid backup file."); } };
  const doRestore = async () => { setBusy(true); try { const pre: any = {}; for (const k of restore.keys) pre[k] = await read(k); downloadJson(`techdev52-pre-restore-${Date.now()}.json`, pre); const u: any = {}; restore.keys.forEach((k: string) => (u[k] = restore.data[k] ?? null)); await multi(u); logAction("restore", restore.keys.join(",")); t.ok("Restored. A copy of the previous data was downloaded first."); setRestore(null); } catch (e) { t.fail(e, "restore"); } finally { setBusy(false); } };
  const maintenance = d.set.data?.maintenanceMode === true;
  const card = (t: string, c: any) => <section className="card p-5"><h2 className="font-display font-bold mb-3">{t}</h2>{c}</section>;
  return (<><PageHeader title="System" sub={`TECH_DEV52 Admin v${APP_VERSION}`} />
    <div className="grid gap-5 lg:grid-cols-2 max-w-6xl">
      {card("Connection", <div className="space-y-2 text-sm"><p className="flex items-center gap-2">{online === null ? <Skel className="h-5 w-24" /> : online ? <><Wifi size={16} className="text-emerald-500" /> Connected to Realtime Database</> : <><WifiOff size={16} className="text-red-500" /> Not connected</>}</p>
        <p className="text-slate-500">Read latency: {ms === null ? "-" : `${ms} ms`}</p><button className="btn-ghost" onClick={ping}>Re-test</button>
        <dl className="pt-3 text-xs space-y-1 text-slate-500"><div>Project: {firebaseConfig.projectId}</div><div className="break-all">Database: {firebaseConfig.databaseURL}</div><div>Storage bucket: {firebaseConfig.storageBucket}</div><div>Mode: {import.meta.env.MODE}</div></dl></div>)}
      {card("Maintenance mode", <><p className="text-sm text-slate-500">Sets siteSettings/maintenanceMode for the student site. {maintenance ? <Badge tone="amber">On</Badge> : <Badge tone="green">Off</Badge>}</p><button className={`mt-3 ${maintenance ? "btn-primary" : "btn-danger"}`} onClick={() => setMaint(true)}>{maintenance ? "Turn off" : "Turn on"}</button></>)}
      {card("Data validation", issues === null ? <Skel className="h-24" /> : !issues.length ? <p className="text-sm text-emerald-600">No problems found across courses, lessons, enrollments and categories.</p> : <ul className="text-sm space-y-1 max-h-60 overflow-y-auto list-disc pl-5">{issues.slice(0, 100).map((i, k) => <li key={k}>{i}</li>)}</ul>)}
      {card("Error log", errs.loading ? <Skel className="h-24" /> : (() => { const e = errs.rows.filter((l) => l.level === "error").slice(0, 8); return !e.length ? <p className="text-sm text-slate-500">No errors recorded.</p> : <ul className="text-sm space-y-2">{e.map((l) => <li key={l.id}><p className="truncate">{l.detail}</p><p className="text-xs text-slate-500">{l.email} / {fmtDateTime(l.at)}</p></li>)}</ul>; })())}
      {card("Backup", <><p className="text-sm text-slate-500 mb-3">Downloads the selected content nodes as JSON. Student accounts, enrollments and progress are not included.</p><div className="grid grid-cols-2 gap-1 text-sm mb-3">{NODES.map((n) => <label key={n} className="flex items-center gap-2"><input type="checkbox" checked={!!sel[n]} onChange={(e) => setSel({ ...sel, [n]: e.target.checked })} />{n}</label>)}</div><button className="btn-primary" disabled={busy} onClick={backup}>{busy ? <Spinner /> : <Download size={16} />} Download backup</button></>)}
      {card("Restore", role === "super" ? <><p className="text-sm text-slate-500 mb-3">Replaces the content nodes found in a backup file. The current data is downloaded first. Requires typing a confirmation word.</p><button className="btn-danger" onClick={() => file.current?.click()}><Upload size={16} /> Choose backup file</button><input ref={file} type="file" accept="application/json" hidden onChange={(e) => { pick(e.target.files?.[0]); e.target.value = ""; }} /></> : <p className="text-sm text-slate-500">Only Super Admins can restore data.</p>)}
    </div>
    <Confirm open={!!restore} title="Restore from backup?" typeToConfirm="RESTORE" confirmLabel="Restore now" busy={busy} onCancel={() => setRestore(null)} onConfirm={doRestore} body={<>This will <b>replace</b> these nodes with the contents of {restore?.name}: <b>{restore?.keys.join(", ")}</b>. Anything created since the backup in those nodes will be lost.</>} />
    <Confirm open={maint} title={maintenance ? "Turn off maintenance mode?" : "Turn on maintenance mode?"} confirmLabel="Confirm" busy={busy} onCancel={() => setMaint(false)} body="This changes a flag in siteSettings. The student site must read it to show a maintenance page." onConfirm={async () => { setBusy(true); try { await patch("siteSettings", { maintenanceMode: !maintenance }); logAction("maintenance", String(!maintenance)); t.ok("Updated."); setMaint(false); } catch (e) { t.fail(e); } finally { setBusy(false); } }} /></>);
}
