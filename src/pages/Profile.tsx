import { useState } from "react";
import { LogOut } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useLast } from "../hooks/useDb";
import { ROLE_LABEL } from "../lib/roles";
import { fmtDateTime } from "../lib/format";
import { useToast } from "../context/ToastContext";
import { PageHeader, Spinner, TableSkeleton } from "../components/ui/basics";

export default function Profile() {
  const { user, role, reset, logout, can } = useAuth(); const t = useToast(); const [busy, setBusy] = useState(false); const logs = useLast(can("system") ? "adminLogs" : null, "at", 60);
  const mine = logs.rows.filter((l) => l.uid === user?.uid && l.action === "login").slice(0, 10);
  const row = (k: string, v: any) => <div className="flex justify-between gap-4 py-2 text-sm"><dt className="text-slate-500">{k}</dt><dd className="text-right break-all">{v}</dd></div>;
  return (<><PageHeader title="Profile & sessions" />
    <div className="grid gap-5 lg:grid-cols-2 max-w-5xl">
      <div className="card p-5"><h2 className="font-display font-bold mb-2">Account</h2><dl className="divide-y divide-slate-100 dark:divide-slate-800">{row("Name", user?.displayName || "-")}{row("Email", user?.email)}{row("Role", role && ROLE_LABEL[role])}{row("User ID", <code className="text-xs">{user?.uid}</code>)}{row("Account created", fmtDateTime(Date.parse(user?.metadata.creationTime || "")))}{row("Last sign-in", fmtDateTime(Date.parse(user?.metadata.lastSignInTime || "")))}</dl>
        <button className="btn-ghost mt-4" disabled={busy} onClick={async () => { setBusy(true); try { await reset(user!.email!); t.ok("Password reset email sent."); } catch (e) { t.fail(e); } finally { setBusy(false); } }}>{busy && <Spinner />} Email me a password reset link</button></div>
      <div className="card p-5"><h2 className="font-display font-bold mb-2">Session</h2><p className="text-sm text-slate-500">You are signed out automatically after 30 minutes without activity. Signing out ends the session in this browser. Ending sessions on other devices needs the Firebase Admin SDK and is not available from this panel.</p>
        <button className="btn-danger mt-4" onClick={logout}><LogOut size={16} /> Sign out</button>
        <h3 className="font-medium mt-6 mb-2 text-sm">Recent logins</h3>{!can("system") ? <p className="text-sm text-slate-500">Login history is visible to Admins and Super Admins.</p> : logs.loading ? <TableSkeleton rows={3} /> : !mine.length ? <p className="text-sm text-slate-500">No recorded logins yet.</p> : <ul className="text-sm space-y-1">{mine.map((l) => <li key={l.id} className="flex justify-between"><span>{fmtDateTime(l.at)}</span><span className="text-slate-500 truncate max-w-[50%]">{l.detail}</span></li>)}</ul>}</div></div></>);
}
