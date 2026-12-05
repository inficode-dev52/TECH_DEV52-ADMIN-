import { useEffect, useState, useCallback, useMemo } from "react";
import { ref, onValue } from "firebase/database";
import { db } from "../firebase";
import { errMsg, toList } from "../lib/format";

export function useDb<T = any>(path: string | null) {
  const [data, setData] = useState<T | null>(null); const [loading, setLoading] = useState(!!path); const [error, setError] = useState<string | null>(null); const [n, setN] = useState(0);
  const retry = useCallback(() => setN((x) => x + 1), []);
  useEffect(() => {
    if (!path) { setLoading(false); setData(null); return; }
    setLoading(true); setError(null);
    const off = onValue(ref(db, path), (s) => { setData(s.val()); setLoading(false); }, (e) => { console.error("[RTDB DENIED]", path, e); setError(`${path}: ${errMsg(e)}`); setLoading(false); });
    return () => off();
  }, [path, n]);
  return { data, loading, error, retry };
}
export function useList(path: string | null) {
  const r = useDb<any>(path); const rows = useMemo(() => toList(r.data), [r.data]); return { ...r, rows };
}

import { query, orderByChild, limitToLast } from "firebase/database";
/** Latest N records ordered by a child key (requires .indexOn in rules, e.g. adminLogs/at). */
export function useLast(path: string | null, key: string, n: number) {
  const [rows, setRows] = useState<any[]>([]); const [loading, setLoading] = useState(!!path); const [error, setError] = useState<string | null>(null); const [c, setC] = useState(0);
  useEffect(() => { if (!path) { setLoading(false); return; } setLoading(true); setError(null);
    const off = onValue(query(ref(db, path), orderByChild(key), limitToLast(n)), (s) => { const a: any[] = []; s.forEach((ch) => { a.push({ id: ch.key, ...ch.val() }); }); setRows(a.reverse()); setLoading(false); }, (e) => { console.error("[RTDB DENIED]", path, e); setError(`${path}: ${errMsg(e)}`); setLoading(false); });
    return () => off(); }, [path, key, n, c]);
  return { rows, loading, error, retry: () => setC((x) => x + 1) };
}
