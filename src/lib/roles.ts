export type Role = "super" | "admin" | "content" | "support";
export const ROLE_LABEL: Record<Role, string> = { super: "Super Admin", admin: "Admin", content: "Content Manager", support: "Support Manager" };
const ALL: Role[] = ["super", "admin", "content", "support"];
/** Mirrors firebase/build_rules.py. The rules are the real enforcement; this only shapes the UI. */
export const PERM: Record<string, Role[]> = {
  dashboard: ALL, notifications: ALL, profile: ALL,
  courses: ["super", "admin", "content"], structure: ["super", "admin", "content"], categories: ["super", "admin", "content"],
  homepage: ["super", "admin", "content"], social: ["super", "admin", "content"], announcements: ["super", "admin", "content"],
  testimonials: ["super", "admin", "content"], media: ["super", "admin", "content"],
  students: ["super", "admin", "support"], enrollments: ["super", "admin", "support"], contacts: ["super", "admin", "support"], analytics: ["super", "admin", "support"],
  settings: ["super", "admin"], payments: ["super", "admin"], system: ["super", "admin"], staff: ["super"],
};
