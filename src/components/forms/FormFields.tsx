import { Field } from "../ui/basics";
import ImageField from "./ImageField";
import { isEmail, isUrl } from "../../lib/format";

export interface FDef { key: string; label: string; type?: "text" | "url" | "email" | "tel" | "textarea" | "number" | "select" | "checkbox" | "datetime" | "image"; required?: boolean; options?: [string, string][]; hint?: string; slugFrom?: string; min?: number; max?: number }
const toLocal = (t?: number) => { if (!t) return ""; const d = new Date(t); d.setMinutes(d.getMinutes() - d.getTimezoneOffset()); return d.toISOString().slice(0, 16); };
export function validate(fields: FDef[], v: any): string {
  for (const f of fields) { const x = v[f.key];
    if (f.required && (x === undefined || x === null || String(x).trim() === "")) return `${f.label} is required.`;
    if (x === undefined || x === "" || x === null) continue;
    if (f.type === "url" || f.type === "image") { if (!isUrl(String(x))) return `${f.label} must be a valid http(s) URL.`; }
    if (f.type === "email" && !isEmail(String(x))) return `${f.label} must be a valid email.`;
    if (f.type === "number") { const n = Number(x); if (Number.isNaN(n)) return `${f.label} must be a number.`; if (f.min !== undefined && n < f.min) return `${f.label} must be at least ${f.min}.`; if (f.max !== undefined && n > f.max) return `${f.label} must be at most ${f.max}.`; } }
  return "";
}
export function normalize(fields: FDef[], v: any) {
  const out: any = {};
  for (const f of fields) { let x = v[f.key]; if (typeof x === "string") x = x.trim();
    if (f.type === "number") x = x === "" || x === undefined ? null : Number(x); if (f.type === "checkbox") x = !!x; if (x === undefined || x === "") x = null; out[f.key] = x; }
  return out;
}
export default function FormFields({ fields, v, set }: { fields: FDef[]; v: any; set: (k: string, val: any) => void }) {
  return <div className="space-y-4">{fields.map((f) => (
    <Field key={f.key} label={f.label} hint={f.hint}>
      {f.type === "textarea" ? <textarea className="input min-h-[100px]" value={v[f.key] ?? ""} onChange={(e) => set(f.key, e.target.value)} />
        : f.type === "select" ? <select className="input" value={v[f.key] ?? ""} onChange={(e) => set(f.key, e.target.value)}>{!f.required && <option value="">None</option>}{f.options!.map(([val, l]) => <option key={val} value={val}>{l}</option>)}</select>
        : f.type === "checkbox" ? <input type="checkbox" className="h-5 w-5 rounded" checked={!!v[f.key]} onChange={(e) => set(f.key, e.target.checked)} />
        : f.type === "image" ? <ImageField value={v[f.key] || ""} onChange={(x) => set(f.key, x)} />
        : f.type === "datetime" ? <input className="input" type="datetime-local" value={toLocal(v[f.key])} onChange={(e) => set(f.key, e.target.value ? new Date(e.target.value).getTime() : null)} />
        : <input className="input" type={f.type === "number" ? "number" : f.type === "email" ? "email" : f.type === "tel" ? "tel" : "text"} min={f.min} max={f.max} step={f.type === "number" ? "any" : undefined} value={v[f.key] ?? ""} onChange={(e) => set(f.key, e.target.value)} />}
    </Field>))}</div>;
}
