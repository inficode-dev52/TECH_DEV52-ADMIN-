import { useState } from "react";
import { ImageOff } from "lucide-react";
export default function Thumb({ src, title, className = "" }: { src?: string; title: string; className?: string }) {
  const [bad, setBad] = useState(false); const [ok, setOk] = useState(false);
  if (!src || bad) return <div role="img" aria-label={title} className={`grid place-items-center bg-slate-100 dark:bg-slate-800 text-slate-400 ${className}`}><ImageOff size={22} /></div>;
  return <div className={`relative overflow-hidden ${className}`}>{!ok && <div className="shimmer absolute inset-0 rounded-none" />}<img src={src} alt={title} loading="lazy" onLoad={() => setOk(true)} onError={() => setBad(true)} className={`h-full w-full object-cover ${ok ? "" : "opacity-0"}`} /></div>;
}
