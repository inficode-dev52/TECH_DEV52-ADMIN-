import { ReactNode, useMemo, useState, useEffect } from "react";
import { ArrowDown, ArrowUp, ChevronLeft, ChevronRight, Search } from "lucide-react";
import { Empty } from "./basics";

export interface Col<T = any> { key: string; label: string; render?: (r: T) => ReactNode; sort?: (r: T) => string | number; className?: string; hideOnMobile?: boolean }
interface Props<T> { rows: T[]; cols: Col<T>[]; searchText?: (r: T) => string; pageSize?: number; actions?: (r: T) => ReactNode; filters?: ReactNode; bulk?: { label: string; danger?: boolean; run: (rows: T[]) => void }[]; empty?: string; defaultSort?: { key: string; dir: "asc" | "desc" }; onRow?: (r: T) => void }
/** Search, sort, pagination and bulk selection. Rows become cards on small screens via horizontal scroll container. */
type T = any;
export default function DataTable({ rows, cols, searchText, pageSize = 10, actions, filters, bulk, empty = "Nothing to show", defaultSort, onRow }: Props<any>) {
  const [q, setQ] = useState(""); const [page, setPage] = useState(0); const [sort, setSort] = useState(defaultSort || null); const [sel, setSel] = useState<Record<string, boolean>>({});
  const list = useMemo(() => {
    let l = rows; if (q.trim() && searchText) { const s = q.toLowerCase(); l = l.filter((r) => searchText(r).toLowerCase().includes(s)); }
    if (sort) { const c = cols.find((x) => x.key === sort.key); if (c?.sort) l = [...l].sort((a, b) => { const x = c.sort!(a), y = c.sort!(b); return (x > y ? 1 : x < y ? -1 : 0) * (sort.dir === "asc" ? 1 : -1); }); }
    return l;
  }, [rows, q, sort, cols, searchText]);
  useEffect(() => setPage(0), [q, rows.length]);
  const pages = Math.max(1, Math.ceil(list.length / pageSize)); const view = list.slice(page * pageSize, page * pageSize + pageSize);
  const chosen = list.filter((r) => sel[r.id]);
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2 items-center no-print">
        {searchText && <div className="relative flex-1 min-w-[200px] max-w-sm"><Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" /><input className="input pl-9" placeholder="Search" aria-label="Search" value={q} onChange={(e) => setQ(e.target.value)} /></div>}
        {filters}
        {bulk && chosen.length > 0 && <div className="flex items-center gap-2 ml-auto"><span className="text-sm text-slate-500">{chosen.length} selected</span>{bulk.map((b) => <button key={b.label} className={b.danger ? "btn-danger" : "btn-ghost"} onClick={() => { b.run(chosen); setSel({}); }}>{b.label}</button>)}</div>}
      </div>
      {!list.length ? <Empty title={empty} hint={q ? "Try a different search." : undefined} /> : (
        <div className="card overflow-x-auto"><table className="w-full text-sm min-w-[560px]">
          <thead className="text-left text-slate-500 border-b border-slate-200 dark:border-slate-800"><tr>
            {bulk && <th className="p-3 w-10"><input type="checkbox" aria-label="Select all on page" checked={view.length > 0 && view.every((r) => sel[r.id])} onChange={(e) => setSel({ ...sel, ...Object.fromEntries(view.map((r) => [r.id, e.target.checked])) })} /></th>}
            {cols.map((c) => <th key={c.key} className={`p-3 font-medium ${c.hideOnMobile ? "hidden md:table-cell" : ""}`}>{c.sort ? <button className="inline-flex items-center gap-1" onClick={() => setSort(sort?.key === c.key && sort.dir === "asc" ? { key: c.key, dir: "desc" } : { key: c.key, dir: "asc" })}>{c.label}{sort?.key === c.key && (sort.dir === "asc" ? <ArrowUp size={12} /> : <ArrowDown size={12} />)}</button> : c.label}</th>)}
            {actions && <th className="p-3 text-right no-print">Actions</th>}</tr></thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">{view.map((r) => (
            <tr key={r.id} className={onRow ? "cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/50" : ""} onClick={() => onRow?.(r)}>
              {bulk && <td className="p-3" onClick={(e) => e.stopPropagation()}><input type="checkbox" aria-label="Select row" checked={!!sel[r.id]} onChange={(e) => setSel({ ...sel, [r.id]: e.target.checked })} /></td>}
              {cols.map((c) => <td key={c.key} className={`p-3 align-middle ${c.hideOnMobile ? "hidden md:table-cell" : ""} ${c.className || ""}`}>{c.render ? c.render(r) : (r as any)[c.key]}</td>)}
              {actions && <td className="p-2 text-right no-print" onClick={(e) => e.stopPropagation()}><div className="flex justify-end gap-1 flex-wrap">{actions(r)}</div></td>}</tr>))}</tbody></table></div>)}
      {list.length > pageSize && <div className="flex items-center justify-between text-sm text-slate-500 no-print"><span>{list.length} results</span><div className="flex items-center gap-2"><button className="btn-ghost !p-2" aria-label="Previous page" disabled={page === 0} onClick={() => setPage(page - 1)}><ChevronLeft size={16} /></button><span>Page {page + 1} of {pages}</span><button className="btn-ghost !p-2" aria-label="Next page" disabled={page >= pages - 1} onClick={() => setPage(page + 1)}><ChevronRight size={16} /></button></div></div>}
    </div>
  );
}
