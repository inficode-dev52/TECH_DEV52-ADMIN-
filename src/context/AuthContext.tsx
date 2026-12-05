import { createContext, useContext, useEffect, useRef, useState, ReactNode, useCallback } from "react";
import { onAuthStateChanged, signInWithEmailAndPassword, signOut, sendPasswordResetEmail, User } from "firebase/auth";
import { ref, onValue } from "firebase/database";
import { auth, db, persistenceReady } from "../firebase";
import { PERM, Role } from "../lib/roles";
import { logAction } from "../lib/db";

interface Ctx {
  user: User | null; loading: boolean; isAdmin: boolean; role: Role | null; enabled: boolean; expired: boolean;
  can: (m: string) => boolean; login: (e: string, p: string) => Promise<void>; logout: () => Promise<void>; reset: (e: string) => Promise<void>;
}
const C = createContext<Ctx>(null as any); export const useAuth = () => useContext(C);
const IDLE_MS = 30 * 60 * 1000;

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null); const [loading, setLoading] = useState(true);
  const [adm, setAdm] = useState<boolean | null>(null); const [rec, setRec] = useState<any>(undefined); const [expired, setExpired] = useState(false);
  const timer = useRef<any>();
  useEffect(() => {
    let off: (() => void)[] = []; let unsub = () => {}; let dead = false;
    persistenceReady.finally(() => { if (dead) return;
      unsub = onAuthStateChanged(auth, (u) => {
        off.forEach((f) => f()); off = []; setUser(u); setAdm(null); setRec(undefined);
        if (!u) { setLoading(false); return; }
        let a = false, r = false; const done = () => a && r && setLoading(false);
        off.push(onValue(ref(db, `admins/${u.uid}`), (s) => { setAdm(s.val() === true); a = true; done(); }, () => { setAdm(false); a = true; done(); }));
        off.push(onValue(ref(db, `adminRoles/${u.uid}`), (s) => { setRec(s.val()); r = true; done(); }, () => { setRec(null); r = true; done(); }));
      });
    });
    return () => { dead = true; unsub(); off.forEach((f) => f()); };
  }, []);
  const isAdmin = adm === true; const enabled = rec?.enabled !== false;
  const role: Role | null = isAdmin ? ((rec?.role as Role) || "super") : null; // no role record = original admin, treated as Super Admin
  const logout = useCallback(async () => { await signOut(auth); }, []);
  // Idle session expiry
  useEffect(() => {
    if (!user) return; const reset = () => { clearTimeout(timer.current); timer.current = setTimeout(async () => { setExpired(true); await signOut(auth); }, IDLE_MS); };
    const ev = ["pointerdown", "keydown", "scroll"]; ev.forEach((e) => addEventListener(e, reset, { passive: true })); reset();
    return () => { clearTimeout(timer.current); ev.forEach((e) => removeEventListener(e, reset)); };
  }, [user]);
  // Login history, once per browser session
  useEffect(() => { if (isAdmin && enabled && user && !sessionStorage.getItem("td52-login-logged")) { sessionStorage.setItem("td52-login-logged", "1"); logAction("login", navigator.userAgent.slice(0, 120)); } }, [isAdmin, enabled, user]);
  const value: Ctx = {
    user, loading, isAdmin, role, enabled, expired,
    can: (m) => !!role && enabled && (PERM[m] || []).includes(role),
    login: async (e, p) => { setExpired(false); await signInWithEmailAndPassword(auth, e, p); },
    logout: async () => { await logAction("logout"); sessionStorage.removeItem("td52-login-logged"); await logout(); },
    reset: (e) => sendPasswordResetEmail(auth, e),
  };
  return <C.Provider value={value}>{children}</C.Provider>;
}
