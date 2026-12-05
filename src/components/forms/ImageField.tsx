import { useRef, useState } from "react";
import { ref as sref, uploadBytesResumable, getDownloadURL } from "firebase/storage";
import { Upload } from "lucide-react";
import { storage, auth } from "../../firebase";
import { write, newId } from "../../lib/db";
import { errMsg } from "../../lib/format";
import { useToast } from "../../context/ToastContext";
import { Spinner } from "../ui/basics";

export const ALLOWED = ["image/png", "image/jpeg", "image/webp", "image/gif", "image/svg+xml", "application/pdf"]; export const MAX = 10 * 1024 * 1024;
/** Uploads to Firebase Storage and records metadata under /media. Throws a clear error if Storage is unavailable. */
export async function uploadFile(file: File, onProgress?: (p: number) => void) {
  if (!ALLOWED.includes(file.type)) throw new Error("Only PNG, JPG, WebP, GIF, SVG or PDF files are allowed.");
  if (file.size > MAX) throw new Error("File is larger than 10 MB.");
  const path = `media/${Date.now()}-${file.name.replace(/[^\w.\-]+/g, "_")}`;
  const task = uploadBytesResumable(sref(storage, path), file, { contentType: file.type });
  await new Promise<void>((res, rej) => task.on("state_changed", (s) => onProgress?.(Math.round((s.bytesTransferred / s.totalBytes) * 100)), rej, () => res()));
  const url = await getDownloadURL(task.snapshot.ref);
  await write(`media/${newId("media")}`, { name: file.name, path, url, type: file.type, size: file.size, createdAt: Date.now(), by: auth.currentUser?.email || "" });
  return url;
}
/** URL input with optional upload. Works for pasted external URLs even if Storage is not enabled. */
export default function ImageField({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const input = useRef<HTMLInputElement>(null); const [pct, setPct] = useState<number | null>(null); const t = useToast();
  return (
    <div className="space-y-2"><div className="flex gap-2"><input className="input" placeholder="https://... or upload" value={value || ""} onChange={(e) => onChange(e.target.value)} />
      <button type="button" className="btn-ghost shrink-0" disabled={pct !== null} onClick={() => input.current?.click()}>{pct !== null ? <><Spinner /> {pct}%</> : <><Upload size={16} /> Upload</>}</button></div>
      <input ref={input} type="file" hidden accept={ALLOWED.join(",")} onChange={async (e) => { const f = e.target.files?.[0]; e.target.value = ""; if (!f) return; setPct(0); try { onChange(await uploadFile(f, setPct)); t.ok("Uploaded."); } catch (er) { t.fail(errMsg(er), "upload"); } finally { setPct(null); } }} />
      {value && /\.(png|jpe?g|webp|gif|svg)(\?|$)|firebasestorage/i.test(value) && <img src={value} alt="Preview" className="h-24 rounded-lg border border-slate-200 dark:border-slate-700 object-cover" onError={(e) => ((e.target as HTMLImageElement).style.display = "none")} />}</div>
  );
}
