import { ReactNode, useEffect, useState } from "react";
import { AlertTriangle, Inbox, RefreshCw, X, Loader2 } from "lucide-react";

export const Skel = ({ className = "" }: { className?: string }) => <div className={`shimmer ${className}`} aria-hidden="true" />;
export const TableSkeleton = ({ rows = 6 }: { rows?: number }) => <div className="card p-4 space-y-3" role="status" aria-label="Loading">{Array.from({ length: rows }, (_, i) => <Skel key={i} className="h-10 w-full" />)}</div>;
export const DashboardSkeleton = () => <div className="space-y-6" role="status" aria-label="Loading"><div className="grid gap-4 grid-cols-2 lg:grid-cols-4">{Array.from({ length: 8 }, (_, i) => <Skel key={i} className="h-24" />)}</div><div className="grid gap-4 lg:grid-cols-2"><Skel className="h-72" /><Skel className="h-72" /></div></div>;
export const Spinner = () => <Loader2 size={16} className="animate-spin" aria-hidden="true" />;
export const ErrorState = ({ message, onRetry }: { message: string; onRetry?: () => void }) => (
  <div className="card p-8 text-center" role="alert"><AlertTriangle className="mx-auto text-amber-500" /><p className="mt-3 font-medium">Could not load this data</p><p className="text-sm text-slate-500 mt-1">{message}</p>{onRetry && <button className="btn-ghost mt-4" onClick={onRetry}><RefreshCw size={16} /> Retry</button>}</div>);
export const Empty = ({ title, hint, action }: { title: string; hint?: string; action?: ReactNode }) => (
  <div className="card p-10 text-center"><Inbox className="mx-auto text-slate-400" /><p className="mt-3 font-medium">{title}</p>{hint && <p className="text-sm text-slate-500 mt-1">{hint}</p>}{action && <div className="mt-4">{action}</div>}</div>);
export const PageHeader = ({ title, sub, children }: { title: string; sub?: string; children?: ReactNode }) => (
  <div className="flex flex-wrap items-start justify-between gap-3 mb-6"><div><h1 className="h-page">{title}</h1>{sub && <p className="text-sm text-slate-500 mt-1">{sub}</p>}</div><div className="flex flex-wrap gap-2 no-print">{children}</div></div>);
export const Badge = ({ tone = "slate", children }: { tone?: "slate" | "green" | "amber" | "red" | "blue" | "violet"; children: ReactNode }) => {
  const t = { slate: "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300", green: "bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300", amber: "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300", red: "bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-300", blue: "bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300", violet: "bg-violet-100 text-violet-700 dark:bg-violet-950 dark:text-violet-300" }[tone];
  return <span className={`badge ${t}`}>{children}</span>; };
export const Field = ({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) => <label className="block"><span className="label">{label}</span>{children}{hint && <span className="text-xs text-slate-500 mt-1 block">{hint}</span>}</label>;
export const Stat = ({ icon: I, label, value, loading }: { icon: any; label: string; value: ReactNode; loading?: boolean }) => (
  <div className="card p-4"><div className="flex items-center gap-2 text-slate-500 text-sm"><I size={16} className="text-brand" />{label}</div><p className="mt-2 font-display text-2xl font-bold text-navy dark:text-white">{loading ? <Skel className="h-8 w-16" /> : value}</p></div>);

export function Modal({ open, title, onClose, children, wide }: { open: boolean; title: string; onClose: () => void; children: ReactNode; wide?: boolean }) {
  useEffect(() => { if (!open) return; const h = (e: KeyboardEvent) => e.key === "Escape" && onClose(); addEventListener("keydown", h); document.body.style.overflow = "hidden"; return () => { removeEventListener("keydown", h); document.body.style.overflow = ""; }; }, [open, onClose]);
  if (!open) return null;
  return <div className="fixed inset-0 z-[90] grid place-items-center p-3 sm:p-6" role="dialog" aria-modal="true" aria-label={title}><div className="absolute inset-0 bg-slate-900/50 backdrop-blur-sm" onClick={onClose} />
    <div className={`relative card w-full ${wide ? "max-w-3xl" : "max-w-lg"} max-h-[92dvh] overflow-y-auto p-5 sm:p-6`}><div className="flex items-center justify-between mb-4"><h2 className="font-display text-lg font-bold">{title}</h2><button className="p-2 -mr-2" aria-label="Close" onClick={onClose}><X size={18} /></button></div>{children}</div></div>;
}
export function Confirm({ open, title, body, confirmLabel = "Delete", typeToConfirm, busy, onCancel, onConfirm }: { open: boolean; title: string; body: ReactNode; confirmLabel?: string; typeToConfirm?: string; busy?: boolean; onCancel: () => void; onConfirm: () => void }) {
  const [t, setT] = useState("");
  return <Modal open={open} title={title} onClose={onCancel}><div className="text-sm text-slate-600 dark:text-slate-300">{body}</div>
    {typeToConfirm && <div className="mt-4"><Field label={`Type ${typeToConfirm} to confirm`}><input className="input" value={t} onChange={(e) => setT(e.target.value)} /></Field></div>}
    <div className="mt-5 flex justify-end gap-2"><button className="btn-ghost" onClick={onCancel}>Cancel</button><button className="btn-primary !bg-red-600 hover:!bg-red-700" disabled={busy || (!!typeToConfirm && t !== typeToConfirm)} onClick={onConfirm}>{busy && <Spinner />} {confirmLabel}</button></div></Modal>;
}
