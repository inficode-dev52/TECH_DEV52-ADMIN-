import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Search } from "lucide-react";
import { read } from "../../lib/db";
import { toList } from "../../lib/format";
import { useAuth } from "../../context/AuthContext";
import { Modal, Skel } from "../ui/basics";
import { PERM } from "../../lib/roles";

const PAGES: [string, string, string][] = [["Dashboard", "/", "dashboard"], ["Courses", "/courses", "courses"], ["New course", "/courses/new", "courses"], ["Modules & lessons", "/structure", "structure"], ["Categories", "/categories", "categories"], ["Students", "/students", "students"], ["Enrollments", "/enrollments", "enrollments"], ["Homepage builder", "/homepage", "homepage"], ["Social links", "/social", "social"], ["Announcements", "/announcements", "announcements"], ["Testimonials", "/testimonials", "testimonials"], ["Contact & support", "/contacts", "contacts"], ["Analytics", "/analytics", "analytics"], ["Media library", "/media", "media"], ["Payments & coupons", "/payments", "payments"], ["Staff & roles", "/staff", "staff"], ["Website settings", "/settings", "settings"], ["System", "/system", "system"], ["Notifications", "/notifications", "notifications"]];
/** Ctrl/Cmd+K: jump to a page, course, student, category or message. Data is fetched once per open, only for what the role can read. */
export default function SearchPalette({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { can } = useAuth(); const nav = useNavigate(); const [q, setQ] = useState(""); const [items, setItems] = useState<{ label: string; sub: string; to: string }[]>([]); const [busy, setBusy] = useState(false); const inp = useRef<HTMLInputElement>(null); const [sel, setSel] = useState(0);
  useEffect(() => { if (!open) return; setQ(""); setSel(0); setTimeout(() => inp.current?.focus(), 50); setBusy(true);
    (async () => { const out: any[] = []; const safe = async (p: string, f: (r: any) => void, ok: boolean) => { if (!ok) return; try { toList(await read(p)).forEach(f); } catch { /* role cannot read this node */ } };
      await Promise.all([safe("courseDrafts", (c) => out.push({ label: c.title, sub: "Course", to: `/courses/${c.id}` }), can("courses")), safe("categories", (c) => out.push({ label: c.name, sub: "Category", to: "/categories" }), can("categories")),
        safe("users", (u) => out.push({ label: u.name || u.email, sub: `Student ${u.email}`, to: `/students?focus=${u.id}` }), can("students")), safe("contacts", (c) => out.push({ label: `${c.name}: ${String(c.message).slice(0, 50)}`, sub: "Message", to: "/contacts" }), can("contacts"))]);
      setItems(out); setBusy(false); })(); }, [open]);
  const results = useMemo(() => { const s = q.toLowerCase().trim(); const pages = PAGES.filter(([, , m]) => (PERM[m] ? can(m) : true)).map(([label, to]) => ({ label, sub: "Page", to }));
    return [...pages, ...items].filter((i) => !s || (i.label + " " + i.sub).toLowerCase().includes(s)).slice(0, 12); }, [q, items]);
  const go = (to: string) => { onClose(); nav(to); };
  return <Modal open={open} title="Search" onClose={onClose}>
    <div className="relative"><Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" /><input ref={inp} className="input pl-9" placeholder="Pages, courses, students, categories, messages" aria-label="Search" value={q} onChange={(e) => { setQ(e.target.value); setSel(0); }}
      onKeyDown={(e) => { if (e.key === "ArrowDown") { e.preventDefault(); setSel((s) => Math.min(s + 1, results.length - 1)); } if (e.key === "ArrowUp") { e.preventDefault(); setSel((s) => Math.max(s - 1, 0)); } if (e.key === "Enter" && results[sel]) go(results[sel].to); }} /></div>
    <ul className="mt-3 space-y-1" role="listbox">{results.map((r, i) => <li key={r.to + r.label + i}><button role="option" aria-selected={i === sel} className={`w-full text-left rounded-lg px-3 py-2 text-sm ${i === sel ? "bg-slate-100 dark:bg-slate-800" : ""}`} onClick={() => go(r.to)} onMouseEnter={() => setSel(i)}><span className="font-medium">{r.label}</span> <span className="text-slate-500 text-xs">{r.sub}</span></button></li>)}
      {!results.length && !busy && <li className="text-sm text-slate-500 px-3 py-4">No matches.</li>}{busy && <li><Skel className="h-8 mt-2" /></li>}</ul></Modal>;
}
