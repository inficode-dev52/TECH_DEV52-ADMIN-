import { FormEvent, useState } from "react";
import { Link } from "react-router-dom";
import { Lock } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { errMsg, isEmail } from "../lib/format";
import { Field, Spinner } from "../components/ui/basics";

const Shell = ({ title, sub, children }: any) => (
  <div className="min-h-dvh grid lg:grid-cols-2"><div className="hidden lg:flex flex-col justify-between bg-navy p-12 text-white"><div className="flex items-center gap-2 font-display font-extrabold text-xl"><span className="grid h-9 w-9 place-items-center rounded-lg bg-white/15">T</span>TECH_DEV52 Admin</div><div><h2 className="font-display text-4xl font-extrabold leading-tight">Run the whole learning platform from one place.</h2><p className="mt-3 text-blue-200 max-w-md">Courses, students, content and settings, backed by your live Firebase project.</p></div><p className="text-xs text-blue-300">TECH_DEV52 Learning Management System</p></div>
    <div className="grid place-items-center p-6"><div className="w-full max-w-sm"><div className="grid h-11 w-11 place-items-center rounded-xl bg-navy text-white lg:hidden mb-4"><Lock size={18} /></div><h1 className="h-page">{title}</h1><p className="text-sm text-slate-500 mt-1">{sub}</p><div className="mt-6">{children}</div></div></div></div>);
export default function Login() {
  const { login, expired } = useAuth(); const [email, setEmail] = useState(""); const [pw, setPw] = useState(""); const [busy, setBusy] = useState(false); const [err, setErr] = useState("");
  const submit = async (e: FormEvent) => { e.preventDefault(); setErr(""); if (!isEmail(email)) return setErr("Enter a valid email."); if (!pw) return setErr("Enter your password.");
    setBusy(true); try { await login(email, pw); } catch (x) { setErr(errMsg(x)); } finally { setBusy(false); } };
  return <Shell title="Admin sign in" sub="Use your staff account."><form onSubmit={submit} className="space-y-4" noValidate>
    {expired && <p role="status" className="rounded-xl bg-amber-50 text-amber-800 dark:bg-amber-950 dark:text-amber-200 text-sm p-3">Your session ended after 30 minutes of inactivity. Sign in again.</p>}
    <Field label="Email"><input className="input" type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} /></Field>
    <Field label="Password"><input className="input" type="password" autoComplete="current-password" value={pw} onChange={(e) => setPw(e.target.value)} /></Field>
    {err && <p role="alert" className="text-sm text-red-600">{err}</p>}<button className="btn-primary w-full" disabled={busy}>{busy && <Spinner />} Sign in</button>
    <p className="text-sm text-center"><Link to="/forgot" className="text-brand">Forgot password?</Link></p></form></Shell>;
}
export function Forgot() {
  const { reset } = useAuth(); const [email, setEmail] = useState(""); const [busy, setBusy] = useState(false); const [msg, setMsg] = useState<{ ok: boolean; t: string } | null>(null);
  const submit = async (e: FormEvent) => { e.preventDefault(); if (!isEmail(email)) return setMsg({ ok: false, t: "Enter a valid email." }); setBusy(true); try { await reset(email); setMsg({ ok: true, t: "If that account exists, a reset link has been sent." }); } catch (x) { setMsg({ ok: false, t: errMsg(x) }); } finally { setBusy(false); } };
  return <Shell title="Reset password" sub="We will email you a reset link."><form onSubmit={submit} className="space-y-4" noValidate><Field label="Email"><input className="input" type="email" value={email} onChange={(e) => setEmail(e.target.value)} /></Field>
    {msg && <p role={msg.ok ? "status" : "alert"} className={`text-sm ${msg.ok ? "text-emerald-600" : "text-red-600"}`}>{msg.t}</p>}<button className="btn-primary w-full" disabled={busy}>{busy && <Spinner />} Send reset link</button><p className="text-sm text-center"><Link to="/" className="text-brand">Back to sign in</Link></p></form></Shell>;
}
