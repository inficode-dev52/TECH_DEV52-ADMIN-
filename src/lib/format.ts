export const slugify = (s: string) => s.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 80);
export const isUrl = (s: string) => { try { const u = new URL(s); return u.protocol === "https:" || u.protocol === "http:"; } catch { return false; } };
export const isEmail = (s: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s);
export const toList = (o: any): any[] => (o ? Object.entries(o).map(([id, v]: any) => ({ id, ...(typeof v === "object" && v ? v : { value: v }) })) : []);
export const fmtDate = (t?: number) => (t ? new Date(t).toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" }) : "-");
export const fmtDateTime = (t?: number) => (t ? new Date(t).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" }) : "-");
export const bytes = (n = 0) => (n < 1024 ? `${n} B` : n < 1048576 ? `${(n / 1024).toFixed(1)} KB` : `${(n / 1048576).toFixed(1)} MB`);
export function errMsg(e: any): string {
  const s = `${e?.code || ""} ${e?.message || ""}`;
  if (/permission[_-]denied/i.test(s)) return "Permission denied. Your role or the database rules do not allow this action.";
  if (/storage\/unauthorized/.test(s)) return "Storage refused the upload. Check Firebase Storage rules (see README).";
  if (/storage\/(unknown|bucket-not-found|project-not-found)|retry-limit/.test(s)) return "Firebase Storage is not available. Enable Storage in the Firebase console and check the bucket name.";
  if (/network|unavailable/i.test(s)) return "Network problem. Check your connection and retry.";
  const map: Record<string, string> = { "auth/invalid-credential": "Email or password is incorrect.", "auth/wrong-password": "Email or password is incorrect.", "auth/user-not-found": "No account uses that email.", "auth/too-many-requests": "Too many attempts. Wait and retry.", "auth/invalid-email": "Enter a valid email.", "auth/email-already-in-use": "That email already has an account.", "auth/weak-password": "Use at least 6 characters.", "auth/user-disabled": "This account is disabled." };
  return map[e?.code] || e?.message || "Something went wrong.";
}
export const dayKey = (t: number) => new Date(t).toISOString().slice(0, 10);
