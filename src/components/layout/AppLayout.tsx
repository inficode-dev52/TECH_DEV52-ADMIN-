import { Suspense, useEffect, useState } from "react";
import { NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { Bell, BookOpen, Boxes, ChevronsLeft, ChevronsRight, CreditCard, GraduationCap, Home, Image, LayoutDashboard, LogOut, Mail, Megaphone, Menu, Moon, Quote, Search, Settings, Share2, Shield, Sun, Tags, Users, X, BarChart3, Activity, UserCog, ImagePlus, Layers, User } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { useNotifications } from "../../hooks/useNotifications";
import { ROLE_LABEL } from "../../lib/roles";
import { DashboardSkeleton } from "../ui/basics";
import SearchPalette from "./SearchPalette";

const NAV: [string, string, any, string][] = [
  ["/", "Dashboard", LayoutDashboard, "dashboard"], ["/courses", "Courses", BookOpen, "courses"], ["/structure", "Modules & lessons", Layers, "structure"], ["/categories", "Categories", Tags, "categories"],
  ["/students", "Students", Users, "students"], ["/enrollments", "Enrollments", GraduationCap, "enrollments"], ["/homepage", "Homepage builder", Home, "homepage"], ["/social", "Social links", Share2, "social"],
  ["/announcements", "Announcements", Megaphone, "announcements"], ["/testimonials", "Testimonials", Quote, "testimonials"], ["/contacts", "Contact & support", Mail, "contacts"],
  ["/analytics", "Analytics", BarChart3, "analytics"], ["/media", "Media library", ImagePlus, "media"], ["/payments", "Payments & coupons", CreditCard, "payments"],
  ["/staff", "Staff & roles", UserCog, "staff"], ["/settings", "Website settings", Settings, "settings"], ["/system", "System", Activity, "system"],
];
export default function AppLayout() {
  const { can, user, role, logout } = useAuth(); const nav = useNavigate(); const loc = useLocation();
  const [collapsed, setCollapsed] = useState(false); const [drawer, setDrawer] = useState(false); const [dark, setDark] = useState(document.documentElement.classList.contains("dark")); const [find, setFind] = useState(false); const [menu, setMenu] = useState(false);
  const { unread } = useNotifications();
  useEffect(() => { setDrawer(false); setMenu(false); }, [loc.pathname]);
  useEffect(() => { const h = (e: KeyboardEvent) => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") { e.preventDefault(); setFind(true); } }; addEventListener("keydown", h); return () => removeEventListener("keydown", h); }, []);
  const toggleTheme = () => { const d = !dark; setDark(d); document.documentElement.classList.toggle("dark", d); try { localStorage.setItem("td52-theme", d ? "dark" : "light"); } catch {} };
  const links = NAV.filter(([, , , m]) => can(m));
  const side = (mini: boolean) => <nav className="flex flex-col gap-0.5" aria-label="Admin">{links.map(([to, label, I]) => (
    <NavLink key={to} to={to} end={to === "/"} title={label} className={({ isActive }) => `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm min-h-[40px] ${isActive ? "bg-navy text-white dark:bg-brand" : "text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"}`}><I size={18} className="shrink-0" />{!mini && <span className="truncate">{label}</span>}</NavLink>))}</nav>;
  return (
    <div className="min-h-dvh md:flex">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:z-[100] focus:top-2 focus:left-2 btn-primary">Skip to content</a>
      <aside className={`hidden md:flex flex-col shrink-0 border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 h-dvh sticky top-0 p-3 transition-all ${collapsed ? "w-[68px]" : "w-64"}`}>
        <div className="flex items-center gap-2 px-2 h-12 mb-2"><span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-navy text-white font-bold">T</span>{!collapsed && <span className="font-display font-extrabold text-navy dark:text-white truncate">TECH_DEV52 Admin</span>}</div>
        <div className="flex-1 overflow-y-auto">{side(collapsed)}</div>
        <button className="btn-ghost mt-2 !p-2" aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"} onClick={() => setCollapsed(!collapsed)}>{collapsed ? <ChevronsRight size={16} /> : <><ChevronsLeft size={16} /> Collapse</>}</button>
      </aside>
      {drawer && <div className="fixed inset-0 z-50 md:hidden"><div className="absolute inset-0 bg-slate-900/50" onClick={() => setDrawer(false)} /><div className="absolute left-0 top-0 h-full w-72 bg-white dark:bg-slate-900 p-3 overflow-y-auto"><div className="flex items-center justify-between px-2 h-12"><span className="font-display font-extrabold text-navy dark:text-white">TECH_DEV52 Admin</span><button aria-label="Close menu" onClick={() => setDrawer(false)}><X /></button></div>{side(false)}</div></div>}
      <div className="flex-1 min-w-0">
        <header className="sticky top-0 z-40 flex items-center gap-2 h-14 px-3 sm:px-5 bg-white/85 dark:bg-slate-900/85 backdrop-blur border-b border-slate-200 dark:border-slate-800" style={{ paddingTop: "env(safe-area-inset-top)" }}>
          <button className="md:hidden btn-ghost !p-2" aria-label="Open menu" onClick={() => setDrawer(true)}><Menu size={18} /></button>
          <button className="flex-1 max-w-md flex items-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 px-3 h-10 text-sm text-slate-500" onClick={() => setFind(true)} aria-label="Search everything"><Search size={16} /><span className="truncate">Search</span><kbd className="ml-auto hidden sm:block text-xs border rounded px-1.5">Ctrl K</kbd></button>
          <div className="ml-auto flex items-center gap-1.5">
            <button className="btn-ghost !p-2 relative" aria-label={`Notifications, ${unread} unread`} onClick={() => nav("/notifications")}><Bell size={18} />{unread > 0 && <span className="absolute -top-1 -right-1 grid h-5 min-w-5 place-items-center rounded-full bg-red-500 px-1 text-[10px] text-white">{unread > 99 ? "99+" : unread}</span>}</button>
            <button className="btn-ghost !p-2" aria-label="Toggle dark mode" onClick={toggleTheme}>{dark ? <Sun size={18} /> : <Moon size={18} />}</button>
            <div className="relative"><button className="btn-ghost !px-2" aria-haspopup="menu" aria-expanded={menu} onClick={() => setMenu(!menu)}><span className="grid h-7 w-7 place-items-center rounded-full bg-brand text-white text-xs">{(user?.email || "A")[0].toUpperCase()}</span></button>
              {menu && <div role="menu" className="absolute right-0 mt-2 w-64 card p-2 z-50"><div className="px-3 py-2"><p className="text-sm font-medium truncate">{user?.displayName || user?.email}</p><p className="text-xs text-slate-500 flex items-center gap-1"><Shield size={12} />{role && ROLE_LABEL[role]}</p></div>
                <button role="menuitem" className="w-full flex items-center gap-2 rounded-lg px-3 py-2 text-sm hover:bg-slate-100 dark:hover:bg-slate-800" onClick={() => nav("/profile")}><User size={16} /> Profile & sessions</button>
                <button role="menuitem" className="w-full flex items-center gap-2 rounded-lg px-3 py-2 text-sm hover:bg-slate-100 dark:hover:bg-slate-800" onClick={logout}><LogOut size={16} /> Log out</button></div>}</div>
          </div>
        </header>
        <main id="main" className="p-4 sm:p-6 lg:p-8 max-w-[1400px]"><Suspense fallback={<DashboardSkeleton />}><Outlet /></Suspense></main>
      </div>
      <SearchPalette open={find} onClose={() => setFind(false)} />
    </div>
  );
}
