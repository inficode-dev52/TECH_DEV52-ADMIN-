import { createContext, useCallback, useContext, useState, ReactNode } from "react";
import { CheckCircle2, AlertTriangle, X } from "lucide-react";
import { errMsg, } from "../lib/format";
import { logAction } from "../lib/db";
interface T { id: number; kind: "ok" | "error"; msg: string }
const C = createContext<{ ok: (m: string) => void; fail: (e: any, ctx?: string) => void }>(null as any); export const useToast = () => useContext(C);
export function ToastProvider({ children }: { children: ReactNode }) {
  const [list, setList] = useState<T[]>([]);
  const add = useCallback((kind: "ok" | "error", msg: string) => { const id = Date.now() + Math.random(); setList((l) => [...l, { id, kind, msg }]); setTimeout(() => setList((l) => l.filter((x) => x.id !== id)), kind === "ok" ? 3500 : 7000); }, []);
  const ok = useCallback((m: string) => add("ok", m), [add]);
  const fail = useCallback((e: any, ctx = "") => { const m = typeof e === "string" ? e : errMsg(e); add("error", m); if (!/permission/i.test(m)) logAction("error", `${ctx} ${m}`.trim(), "error"); }, [add]);
  return <C.Provider value={{ ok, fail }}>{children}
    <div className="fixed bottom-4 right-4 left-4 sm:left-auto z-[100] space-y-2 sm:w-96" aria-live="polite">{list.map((t) => (
      <div key={t.id} role={t.kind === "error" ? "alert" : "status"} className={`flex items-start gap-3 rounded-xl border p-3 shadow-lg text-sm bg-white dark:bg-slate-900 ${t.kind === "ok" ? "border-emerald-300 dark:border-emerald-700" : "border-red-300 dark:border-red-700"}`}>
        {t.kind === "ok" ? <CheckCircle2 className="text-emerald-500 shrink-0" size={18} /> : <AlertTriangle className="text-red-500 shrink-0" size={18} />}<p className="flex-1">{t.msg}</p>
        <button aria-label="Dismiss" onClick={() => setList((l) => l.filter((x) => x.id !== t.id))}><X size={16} /></button></div>))}</div></C.Provider>;
}
