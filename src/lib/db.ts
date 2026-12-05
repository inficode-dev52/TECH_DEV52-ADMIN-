import { ref, get, set, update, push, remove } from "firebase/database";
import { db, auth } from "../firebase";

export const newId = (p: string) => push(ref(db, p)).key as string;
export const read = async (p: string) => (await get(ref(db, p))).val();
export const write = (p: string, v: any) => set(ref(db, p), v);
export const patch = (p: string, v: any) => update(ref(db, p), v);
export const del = (p: string) => remove(ref(db, p));
export const multi = (u: Record<string, any>) => update(ref(db), u);

/** Append to the admin activity log. Never blocks the action it describes. */
export async function logAction(action: string, detail = "", level: "info" | "error" = "info") {
  const u = auth.currentUser; if (!u) return;
  try { await write(`adminLogs/${newId("adminLogs")}`, { uid: u.uid, email: u.email || "", action, detail: detail.slice(0, 300), level, at: Date.now() }); } catch { /* logging is best-effort */ }
}

/** Public metadata only. Never includes video URLs. Field names match the student site. */
export const publicView = (c: any, lessonCount: number) => ({
  title: c.title, slug: c.slug, description: c.description || "", thumbnail: c.thumbnail || "", banner: c.banner || "",
  categoryId: c.categoryId || "", instructor: c.instructor || "", difficulty: c.difficulty || "", language: c.language || "",
  accessType: c.accessType, priceLabel: c.accessType === "paid" ? (c.priceLabel || (c.price ? String(c.price) : "")) : "",
  featured: !!c.featured, trending: !!c.trending, requirements: c.requirements || [], learningOutcomes: c.learningOutcomes || [], instructorBio: c.instructorBio || "",
  fullDescription: c.fullDescription || "", trailerUrl: c.trailerUrl || "", duration: c.duration || "", tags: c.tags || [], seoTitle: c.seoTitle || "", seoDescription: c.seoDescription || "", order: c.order ?? 0,
  lessonCount, createdAt: c.createdAt, updatedAt: Date.now(),
});
export async function saveDraft(c: any) { const now = Date.now(); await write(`courseDrafts/${c.id}`, { ...c, createdAt: c.createdAt || now, updatedAt: now }); }
/** Atomic: private course and public record change together or not at all. */
export async function publishCourse(c: any) {
  const now = Date.now(); const lessons = (await read(`lessons/${c.id}`)) || {};
  const full = { ...c, status: "published", createdAt: c.createdAt || now, updatedAt: now };
  const u: Record<string, any> = { [`courseDrafts/${c.id}`]: full, [`courses/${c.id}`]: full };
  u[`publicCourses/${c.id}`] = c.visibility === "hidden" ? null : publicView(full, Object.keys(lessons).length);
  await multi(u);
}
export async function unpublishCourse(c: any) { await multi({ [`courseDrafts/${c.id}`]: { ...c, status: "draft", updatedAt: Date.now() }, [`courses/${c.id}`]: null, [`publicCourses/${c.id}`]: null }); }
export async function deleteCourse(id: string) { await multi({ [`courseDrafts/${id}`]: null, [`courses/${id}`]: null, [`publicCourses/${id}`]: null, [`modules/${id}`]: null, [`lessons/${id}`]: null }); }
export async function syncLessonCount(id: string) {
  const l = (await read(`lessons/${id}`)) || {}; const pub = await read(`publicCourses/${id}`);
  if (pub) await patch(`publicCourses/${id}`, { lessonCount: Object.keys(l).length });
}
export async function slugTaken(slug: string, except?: string) {
  const d = (await read("courseDrafts")) || {}; return Object.entries(d).some(([id, c]: any) => id !== except && c.slug === slug);
}

/** Flip featured/trending on private + published + public copies in one atomic write. */
export async function setCourseFlag(c: any, key: "featured" | "trending", val: boolean) {
  const u: Record<string, any> = { [`courseDrafts/${c.id}/${key}`]: val }; if (c.status === "published") { u[`courses/${c.id}/${key}`] = val; if (c.visibility !== "hidden") u[`publicCourses/${c.id}/${key}`] = val; } await multi(u);
}
export async function reorderCourses(sorted: any[], from: number, to: number) {
  const a = [...sorted]; const [m] = a.splice(from, 1); a.splice(to, 0, m); const u: Record<string, any> = {};
  a.forEach((c, i) => { u[`courseDrafts/${c.id}/order`] = i; if (c.status === "published") { u[`courses/${c.id}/order`] = i; if (c.visibility !== "hidden") u[`publicCourses/${c.id}/order`] = i; } }); await multi(u);
}
export async function duplicateCourse(c: any) {
  const id = newId("courseDrafts"); const all = (await read("courseDrafts")) || {}; const slugs = new Set(Object.values(all).map((x: any) => x.slug)); let slug = `${c.slug}-copy`, n = 2; while (slugs.has(slug)) slug = `${c.slug}-copy-${n++}`;
  const [mods, les] = await Promise.all([read(`modules/${c.id}`), read(`lessons/${c.id}`)]); const now = Date.now();
  await multi({ [`courseDrafts/${id}`]: { ...c, id: null, title: `${c.title} (copy)`, slug, status: "draft", featured: false, trending: false, createdAt: now, updatedAt: now }, ...(mods ? { [`modules/${id}`]: mods } : {}), ...(les ? { [`lessons/${id}`]: les } : {}) });
  return id;
}

/** Create or change an enrollment. Keeps the student site's {status, enrolledAt} shape and appends history. */
export async function setEnrollment(uid: string, cid: string, status: "active" | "pending" | "cancelled", create = false) {
  const by = auth.currentUser?.email || ""; const now = Date.now(); const hid = newId(`enrollments/${uid}/${cid}/history`); const base = `enrollments/${uid}/${cid}`;
  if (create) await multi({ [`${base}/status`]: status, [`${base}/enrolledAt`]: now, [`${base}/grantedByAdmin`]: true, [`${base}/updatedAt`]: now, [`${base}/history/${hid}`]: { status, at: now, by } });
  else await multi({ [`${base}/status`]: status, [`${base}/updatedAt`]: now, [`${base}/history/${hid}`]: { status, at: now, by } });
  logAction("enrollment", `${uid} / ${cid} -> ${status}`);
}
