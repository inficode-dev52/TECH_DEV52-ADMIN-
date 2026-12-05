import { useMemo } from "react";
import { useDb } from "./useDb";
import { useAuth } from "../context/AuthContext";
import { toList } from "../lib/format";
import { auth } from "../firebase";

export interface Notif { id: string; at: number; kind: "student" | "enrollment" | "contact" | "course" | "alert"; title: string; body: string; to: string }
/** Notifications are derived live from real records (no Cloud Functions required). Read/dismissed state is stored per admin in /adminReads. */
export function useNotifications() {
  const { can, user } = useAuth();
  const users = useDb<any>(can("students") ? "users" : null); const enr = useDb<any>(can("enrollments") ? "enrollments" : null);
  const con = useDb<any>(can("contacts") ? "contacts" : null); const drafts = useDb<any>("publicCourses"); const reads = useDb<any>(user ? `adminReads/${user.uid}` : null);
  const list = useMemo(() => {
    const n: Notif[] = []; const titles = drafts.data || {};
    toList(users.data).forEach((u) => n.push({ id: `u_${u.id}`, at: u.createdAt, kind: "student", title: "New student registered", body: u.name || u.email, to: "/students" }));
    Object.entries(enr.data || {}).forEach(([uid, cs]: any) => Object.entries(cs).forEach(([cid, v]: any) => n.push({ id: `e_${uid}_${cid}`, at: v.enrolledAt || 0, kind: "enrollment", title: "New enrollment", body: `${users.data?.[uid]?.email || uid} in ${titles[cid]?.title || cid}`, to: "/enrollments" })));
    toList(con.data).forEach((c) => { n.push({ id: `c_${c.id}`, at: c.createdAt, kind: "contact", title: "New contact message", body: `${c.name}: ${String(c.message).slice(0, 80)}`, to: "/contacts" }); });
    toList(drafts.data).filter((c) => c.status === "published").forEach((c) => n.push({ id: `p_${c.id}_${c.updatedAt}`, at: c.updatedAt, kind: "course", title: "Course published", body: c.title, to: "/courses" }));
    const unresolved = toList(con.data).filter((c) => c.status !== "resolved").length; if (unresolved) n.push({ id: `a_unresolved_${unresolved}`, at: Date.now(), kind: "alert", title: "Unresolved support messages", body: `${unresolved} message(s) need attention`, to: "/contacts" });
    return n.filter((x) => x.at).sort((a, b) => b.at - a.at).slice(0, 200);
  }, [users.data, enr.data, con.data, drafts.data]);
  const r = reads.data || {}; const visible = list.filter((x) => r[x.id] !== "x");
  return { list: visible.map((x) => ({ ...x, read: !!r[x.id] })), unread: visible.filter((x) => !r[x.id]).length, uid: auth.currentUser?.uid };
}
